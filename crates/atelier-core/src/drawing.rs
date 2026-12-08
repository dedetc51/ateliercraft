use crate::{validate_dimension, Error, Orientation, Project, Room};
use serde::Deserialize;
#[derive(Debug, Clone, Copy, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DrawingKind {
    Room,
    Panel,
    Cabinet,
}
#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Drawing {
    pub kind: DrawingKind,
    pub start_um: [i64; 2],
    pub end_um: [i64; 2],
    pub height_um: i64,
    pub thickness_um: i64,
    pub shelves: usize,
    pub snap_um: i64,
}
impl Project {
    pub fn draw_rectangle(&mut self, drawing: Drawing) -> Result<(), Error> {
        self.validate()?;
        if drawing.snap_um != 1 && drawing.snap_um != 10_000 {
            return Err(Error::Invalid("Pas de dessin invalide.".into()));
        }
        let snap = |value: i64| -> Result<i64, Error> {
            if !(0..=100_000_000).contains(&value) {
                return Err(Error::Invalid(
                    "Dessinez dans la zone positive, entre 0 et 100 000 mm.".into(),
                ));
            }
            Ok((value + drawing.snap_um / 2) / drawing.snap_um * drawing.snap_um)
        };
        let a = [snap(drawing.start_um[0])?, snap(drawing.start_um[1])?];
        let b = [snap(drawing.end_um[0])?, snap(drawing.end_um[1])?];
        let x = a[0].min(b[0]);
        let z = a[1].min(b[1]);
        let width = (a[0] - b[0]).abs();
        let depth = (a[1] - b[1]).abs();
        validate_dimension(width)?;
        validate_dimension(depth)?;
        let mut next = self.clone();
        match drawing.kind {
            DrawingKind::Room => {
                next.set_room(Room::new(width, depth, drawing.height_um)?)?;
            }
            DrawingKind::Panel => {
                let mut panel = Project::new("Panneau")?.panels.remove(0);
                panel.name = format!(
                    "Panneau libre {}",
                    next.panels
                        .iter()
                        .filter(|p| p.furniture_id.is_none())
                        .count()
                        + 1
                );
                panel.length_um = width;
                panel.width_um = depth;
                panel.thickness_um = drawing.thickness_um;
                panel.orientation = Orientation::Horizontal;
                panel.position_um = [x + width / 2, drawing.thickness_um / 2, z + depth / 2];
                if next.room.is_none() {
                    return Err(Error::Invalid("Dessinez d’abord la pièce.".into()));
                }
                next.panels.push(panel);
            }
            DrawingKind::Cabinet => {
                let name = format!("Caisson {}", next.furniture.len() + 1);
                next.put_furniture_at(
                    None,
                    &name,
                    [width, drawing.height_um, depth, drawing.thickness_um],
                    drawing.shelves,
                    Some([x, 0, z]),
                )?;
            }
        }
        next.validate()?;
        *self = next;
        Ok(())
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    fn drawing(kind: DrawingKind, a: [i64; 2], b: [i64; 2]) -> Drawing {
        Drawing {
            kind,
            start_um: a,
            end_um: b,
            height_um: 720_000,
            thickness_um: 18_000,
            shelves: 2,
            snap_um: 10_000,
        }
    }
    fn project() -> Project {
        let mut p = Project::new("Dessin").unwrap();
        p.panels.clear();
        p.draw_rectangle(Drawing {
            height_um: 2_500_000,
            ..drawing(DrawingKind::Room, [0, 0], [4_000_000, 3_000_000])
        })
        .unwrap();
        p
    }
    #[test]
    fn draws_reversed_corners_with_exact_dimensions_and_position() {
        let mut p = project();
        p.draw_rectangle(drawing(
            DrawingKind::Cabinet,
            [800_000, 760_000],
            [200_000, 200_000],
        ))
        .unwrap();
        let f = &p.furniture[0];
        assert_eq!(f.width_um, 600_000);
        assert_eq!(f.depth_um, 560_000);
        assert_eq!(f.position_um, [200_000, 0, 200_000]);
        assert_eq!(p.panels[2].length_um, 564_000);
    }
    #[test]
    fn snap_is_deterministic_and_invalid_strokes_do_not_mutate() {
        let mut p = project();
        p.draw_rectangle(drawing(
            DrawingKind::Panel,
            [11_000, 21_000],
            [614_000, 585_000],
        ))
        .unwrap();
        assert_eq!(
            (p.panels[0].length_um, p.panels[0].width_um),
            (600_000, 570_000)
        );
        let before = p.clone();
        for (a, b) in [
            ([0, 0], [0, 100]),
            ([-1, 0], [100_000, 100_000]),
            ([3_900_000, 0], [4_500_000, 560_000]),
        ] {
            assert!(p.draw_rectangle(drawing(DrawingKind::Panel, a, b)).is_err());
            assert_eq!(p, before);
        }
    }
    #[test]
    fn refuses_overlapping_cabinets_and_room_shrink() {
        let mut p = project();
        p.draw_rectangle(drawing(
            DrawingKind::Cabinet,
            [100_000, 100_000],
            [700_000, 660_000],
        ))
        .unwrap();
        let before = p.clone();
        assert!(p
            .draw_rectangle(drawing(
                DrawingKind::Cabinet,
                [100_000, 100_000],
                [700_000, 660_000]
            ))
            .is_err());
        assert_eq!(p, before);
        assert!(p
            .draw_rectangle(drawing(DrawingKind::Room, [0, 0], [200_000, 200_000]))
            .is_err());
        assert_eq!(p, before);
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("drawing.ateliercraft");
        crate::save(&path, &p).unwrap();
        assert_eq!(crate::load(&path).unwrap(), p);
    }
}
