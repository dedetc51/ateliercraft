use crate::{cabinet_panels, validate_dimension, validate_name, Error, Panel, Project};
use serde::{Deserialize, Serialize};
use uuid::Uuid;
#[derive(Debug, Default, Clone, Copy, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Orientation {
    #[default]
    Horizontal,
    Vertical,
}
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Room {
    pub length_um: i64,
    pub width_um: i64,
    pub height_um: i64,
}
impl Room {
    pub fn new(length: i64, width: i64, height: i64) -> Result<Self, Error> {
        let room = Self {
            length_um: length,
            width_um: width,
            height_um: height,
        };
        room.validate()?;
        Ok(room)
    }
    fn validate(&self) -> Result<(), Error> {
        for value in [self.length_um, self.width_um, self.height_um] {
            validate_dimension(value)?;
        }
        Ok(())
    }
}
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Furniture {
    pub id: Uuid,
    pub name: String,
    pub width_um: i64,
    pub height_um: i64,
    pub depth_um: i64,
    pub thickness_um: i64,
    pub shelves: usize,
    pub position_um: [i64; 3],
}
impl Furniture {
    fn panels(&self) -> Result<Vec<Panel>, Error> {
        validate_name(&self.name)?;
        let (w, h, d, t) = (
            self.width_um,
            self.height_um,
            self.depth_um,
            self.thickness_um,
        );
        if h <= 2 * t || self.shelves > 100 || (self.shelves as i64 + 2) * t >= h {
            return Err(Error::Invalid(
                "Hauteur insuffisante pour les panneaux et étagères.".into(),
            ));
        }
        let mut panels = cabinet_panels(w, h, d, t, self.shelves)?;
        for (i, panel) in panels.iter_mut().enumerate() {
            panel.furniture_id = Some(self.id);
            panel.name = format!("{} / {} {}", self.name, panel.name, i + 1);
            let center = match i {
                0 => {
                    panel.orientation = Orientation::Vertical;
                    [t / 2, h / 2, d / 2]
                }
                1 => {
                    panel.orientation = Orientation::Vertical;
                    [w - t / 2, h / 2, d / 2]
                }
                2 => [w / 2, h - t / 2, d / 2],
                3 => [w / 2, t / 2, d / 2],
                _ => [
                    w / 2,
                    t + (h - 2 * t) * (i as i64 - 3) / (self.shelves as i64 + 1),
                    d / 2,
                ],
            };
            panel.position_um = std::array::from_fn(|axis| self.position_um[axis] + center[axis]);
        }
        Ok(panels)
    }
}
fn overlaps(a: &Furniture, b: &Furniture) -> bool {
    a.position_um[0] < b.position_um[0] + b.width_um
        && a.position_um[0] + a.width_um > b.position_um[0]
        && a.position_um[2] < b.position_um[2] + b.depth_um
        && a.position_um[2] + a.depth_um > b.position_um[2]
}
impl Project {
    pub fn set_room(&mut self, room: Room) -> Result<(), Error> {
        let mut next = self.clone();
        if next.room.is_none() {
            for panel in &mut next.panels {
                if panel.furniture_id.is_none() && panel.position_um == [0, 0, 0] {
                    panel.position_um = match panel.orientation {
                        Orientation::Horizontal => [
                            panel.length_um / 2,
                            panel.thickness_um / 2,
                            panel.width_um / 2,
                        ],
                        Orientation::Vertical => [
                            panel.thickness_um / 2,
                            panel.length_um / 2,
                            panel.width_um / 2,
                        ],
                    };
                }
            }
        }
        next.room = Some(room);
        next.validate()?;
        *self = next;
        Ok(())
    }
    pub fn put_furniture(
        &mut self,
        id: Option<Uuid>,
        name: &str,
        dimensions: [i64; 4],
        shelves: usize,
    ) -> Result<(), Error> {
        self.put_furniture_at(id, name, dimensions, shelves, None)
    }
    pub(crate) fn put_furniture_at(
        &mut self,
        id: Option<Uuid>,
        name: &str,
        dimensions: [i64; 4],
        shelves: usize,
        position: Option<[i64; 3]>,
    ) -> Result<(), Error> {
        self.validate()?;
        let [width, height, depth, thickness] = dimensions;
        if self.furniture.len() >= 100 && id.is_none() {
            return Err(Error::Invalid(
                "100 meubles maximum dans cette alpha.".into(),
            ));
        }
        let room = self
            .room
            .as_ref()
            .ok_or_else(|| Error::Invalid("Configurez d’abord la pièce.".into()))?;
        let existing = if let Some(id) = id {
            Some(
                self.furniture
                    .iter()
                    .find(|f| f.id == id)
                    .ok_or_else(|| Error::Invalid("Meuble introuvable.".into()))?,
            )
        } else {
            None
        };
        let mut furniture = Furniture {
            id: existing.map(|f| f.id).unwrap_or_else(Uuid::new_v4),
            name: name.into(),
            width_um: width,
            height_um: height,
            depth_um: depth,
            thickness_um: thickness,
            shelves,
            position_um: position
                .or_else(|| existing.map(|f| f.position_um))
                .unwrap_or_default(),
        };
        // Validate arithmetic bounds before generating positions.
        for v in [width, height, depth, thickness] {
            validate_dimension(v)?;
        }
        let _ = furniture.panels()?;
        if existing.is_none() && position.is_none() {
            let mut xs = vec![0];
            let mut zs = vec![0];
            for f in &self.furniture {
                xs.push(f.position_um[0] + f.width_um + 100_000);
                zs.push(f.position_um[2] + f.depth_um + 100_000);
            }
            xs.sort_unstable();
            xs.dedup();
            zs.sort_unstable();
            zs.dedup();
            let mut position = None;
            'search: for z in zs {
                for x in &xs {
                    furniture.position_um = [*x, 0, z];
                    if *x + width <= room.length_um
                        && z + depth <= room.width_um
                        && height <= room.height_um
                        && !self.furniture.iter().any(|f| overlaps(&furniture, f))
                    {
                        position = Some([*x, 0, z]);
                        break 'search;
                    }
                }
            }
            furniture.position_um = position.ok_or_else(|| {
                Error::Invalid("Aucune place disponible dans la pièce pour ce meuble.".into())
            })?;
        }
        let mut panels = furniture.panels()?;
        let old: Vec<_> = self
            .panels
            .iter()
            .filter(|p| p.furniture_id == Some(furniture.id))
            .collect();
        for (p, previous) in panels.iter_mut().zip(old) {
            p.id = previous.id;
        }
        let mut next = self.clone();
        next.panels.retain(|p| p.furniture_id != Some(furniture.id));
        next.panels.extend(panels);
        next.furniture.retain(|f| f.id != furniture.id);
        next.furniture.push(furniture);
        next.validate()?;
        *self = next;
        Ok(())
    }
    pub(crate) fn validate_workshop(&self) -> Result<(), Error> {
        if self.furniture.len() > 100 {
            return Err(Error::Invalid("Trop de meubles.".into()));
        }
        if let Some(room) = &self.room {
            room.validate()?;
        }
        let mut ids = std::collections::HashSet::new();
        for furniture in &self.furniture {
            if !ids.insert(furniture.id) {
                return Err(Error::Invalid("Identifiants de meubles dupliqués.".into()));
            }
            let room = self
                .room
                .as_ref()
                .ok_or_else(|| Error::Invalid("Un meuble doit appartenir à une pièce.".into()))?;
            for v in [
                furniture.width_um,
                furniture.height_um,
                furniture.depth_um,
                furniture.thickness_um,
            ] {
                validate_dimension(v)?;
            }
            if furniture.position_um.iter().any(|v| *v < 0)
                || furniture.position_um[1] != 0
                || furniture.position_um[0] > room.length_um - furniture.width_um
                || furniture.position_um[2] > room.width_um - furniture.depth_um
                || furniture.height_um > room.height_um
            {
                return Err(Error::Invalid(
                    "Le meuble dépasse les limites de la pièce.".into(),
                ));
            }
            let generated = furniture.panels()?;
            let stored: Vec<_> = self
                .panels
                .iter()
                .filter(|p| p.furniture_id == Some(furniture.id))
                .collect();
            if generated.len() != stored.len()
                || generated.iter().zip(stored).any(|(a, b)| {
                    a.name != b.name
                        || a.length_um != b.length_um
                        || a.width_um != b.width_um
                        || a.thickness_um != b.thickness_um
                        || a.orientation != b.orientation
                        || a.position_um != b.position_um
                })
            {
                return Err(Error::Invalid(
                    "Les pièces du meuble ne correspondent pas à ses paramètres.".into(),
                ));
            }
        }
        for (i, a) in self.furniture.iter().enumerate() {
            if self.furniture[i + 1..].iter().any(|b| overlaps(a, b)) {
                return Err(Error::Invalid("Deux meubles se chevauchent.".into()));
            }
        }
        for panel in &self.panels {
            if panel
                .position_um
                .iter()
                .any(|v| v.unsigned_abs() > 200_000_000)
            {
                return Err(Error::Invalid("Position de panneau invalide.".into()));
            }
            if panel.furniture_id.is_none() {
                if let Some(room) = &self.room {
                    let extents = match panel.orientation {
                        Orientation::Horizontal => {
                            [panel.length_um, panel.thickness_um, panel.width_um]
                        }
                        Orientation::Vertical => {
                            [panel.thickness_um, panel.length_um, panel.width_um]
                        }
                    };
                    for (axis, limit) in [room.length_um, room.height_um, room.width_um]
                        .into_iter()
                        .enumerate()
                    {
                        if panel.position_um[axis] - extents[axis] / 2 < 0
                            || panel.position_um[axis] + (extents[axis] + 1) / 2 > limit
                        {
                            return Err(Error::Invalid(
                                "Le panneau dépasse les limites de la pièce.".into(),
                            ));
                        }
                    }
                }
            }
            if let Some(id) = panel.furniture_id {
                if !ids.contains(&id) {
                    return Err(Error::Invalid("Meuble parent absent.".into()));
                }
            }
        }
        Ok(())
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    fn project() -> Project {
        let mut p = Project::new("Atelier").unwrap();
        p.panels.clear();
        p.set_room(Room::new(4_000_000, 3_000_000, 2_500_000).unwrap())
            .unwrap();
        p
    }
    #[test]
    fn multiple_cabinets_are_exact_and_persistent() {
        let mut p = project();
        for name in ["Premier", "Second"] {
            p.put_furniture(None, name, [600000, 720000, 560000, 18000], 2)
                .unwrap();
        }
        assert_eq!(p.panels.len(), 12);
        assert_eq!(p.panels[2].length_um, 564000);
        assert!(!overlaps(&p.furniture[0], &p.furniture[1]));
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("room.ateliercraft");
        crate::save(&path, &p).unwrap();
        assert_eq!(crate::load(&path).unwrap(), p);
    }
    #[test]
    fn invalid_room_and_furniture_changes_are_atomic() {
        let mut p = project();
        p.put_furniture(None, "Caisson", [600000, 720000, 560000, 18000], 2)
            .unwrap();
        let before = p.clone();
        assert!(p
            .set_room(Room::new(100000, 100000, 100000).unwrap())
            .is_err());
        assert_eq!(p, before);
        assert!(p
            .put_furniture(None, "Grand", [5000000, 720000, 560000, 18000], 2)
            .is_err());
        assert_eq!(p, before);
        let id = p.furniture[0].id;
        p.put_furniture(Some(id), "Caisson", [800000, 720000, 560000, 18000], 2)
            .unwrap();
        assert_eq!(p.panels[2].length_um, 764000);
        assert_eq!(p.panels[0].id, before.panels[0].id);
    }
}
