//! Domain model independent from Tauri and the viewport. Lengths are integer micrometres.
mod drawing;
mod storage;
mod workshop;
pub use drawing::{Drawing, DrawingKind};
use serde::{Deserialize, Serialize};
pub use storage::{load, save};
use uuid::Uuid;
pub use workshop::{Furniture, Orientation, Room};

pub const FORMAT_VERSION: u32 = 2;
pub const MAX_DIMENSION_UM: i64 = 100_000_000;

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error("{0}")]
    Invalid(String),
    #[error("Erreur de fichier : {0}")]
    Io(#[from] std::io::Error),
    #[error("Archive invalide : {0}")]
    Zip(#[from] zip::result::ZipError),
    #[error("Données invalides : {0}")]
    Json(#[from] serde_json::Error),
}

/// Decimal millimetres, at most three decimal places. No floating point or rounding.
pub fn parse_mm(value: &str) -> Result<i64, Error> {
    let normalized = value.trim().replace(',', ".");
    let mut parts = normalized.split('.');
    let integer = parts.next().unwrap_or_default();
    let fraction = parts.next().unwrap_or_default();
    if integer.is_empty()
        || parts.next().is_some()
        || fraction.len() > 3
        || !integer.bytes().all(|c| c.is_ascii_digit())
        || !fraction.bytes().all(|c| c.is_ascii_digit())
    {
        return Err(Error::Invalid(
            "Saisir une dimension positive en mm (3 décimales maximum).".into(),
        ));
    }
    let whole = integer
        .parse::<i64>()
        .map_err(|_| Error::Invalid("Dimension trop grande.".into()))?;
    let decimals = format!("{fraction:0<3}")
        .parse::<i64>()
        .map_err(|_| Error::Invalid("Dimension invalide.".into()))?;
    let micrometres = whole
        .checked_mul(1000)
        .and_then(|v| v.checked_add(decimals))
        .ok_or_else(|| Error::Invalid("Dimension trop grande.".into()))?;
    validate_dimension(micrometres)?;
    Ok(micrometres)
}

fn validate_dimension(value: i64) -> Result<(), Error> {
    if !(1..=MAX_DIMENSION_UM).contains(&value) {
        return Err(Error::Invalid(
            "Les dimensions doivent être comprises entre 0,001 et 100 000 mm.".into(),
        ));
    }
    Ok(())
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Panel {
    pub id: Uuid,
    pub name: String,
    pub length_um: i64,
    pub width_um: i64,
    pub thickness_um: i64,
    #[serde(default)]
    pub position_um: [i64; 3],
    #[serde(default)]
    pub orientation: Orientation,
    #[serde(default)]
    pub furniture_id: Option<Uuid>,
}
impl Panel {
    pub fn validate(&self) -> Result<(), Error> {
        validate_name(&self.name)?;
        validate_dimension(self.length_um)?;
        validate_dimension(self.width_um)?;
        validate_dimension(self.thickness_um)
    }
    pub fn resize(&mut self, length: &str, width: &str, thickness: &str) -> Result<(), Error> {
        let dimensions = (parse_mm(length)?, parse_mm(width)?, parse_mm(thickness)?);
        self.length_um = dimensions.0;
        self.width_um = dimensions.1;
        self.thickness_um = dimensions.2;
        Ok(())
    }
}

fn validate_name(name: &str) -> Result<(), Error> {
    if name.trim().is_empty() || name.chars().count() > 120 || name.chars().any(char::is_control) {
        return Err(Error::Invalid(
            "Le nom doit contenir de 1 à 120 caractères sans caractères de contrôle.".into(),
        ));
    }
    Ok(())
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Project {
    pub id: Uuid,
    pub name: String,
    pub created_at: u64,
    pub modified_at: u64,
    pub panels: Vec<Panel>,
    #[serde(default)]
    pub room: Option<Room>,
    #[serde(default)]
    pub furniture: Vec<Furniture>,
}
impl Project {
    pub fn new(name: &str) -> Result<Self, Error> {
        validate_name(name)?;
        let now = timestamp()?;
        Ok(Self {
            id: Uuid::new_v4(),
            name: name.trim().into(),
            created_at: now,
            modified_at: now,
            room: None,
            furniture: Vec::new(),
            panels: vec![Panel {
                id: Uuid::new_v4(),
                name: "Panneau 01".into(),
                length_um: 720_000,
                width_um: 560_000,
                thickness_um: 18_000,
                position_um: [0, 0, 0],
                orientation: Orientation::Horizontal,
                furniture_id: None,
            }],
        })
    }
    pub fn validate(&self) -> Result<(), Error> {
        validate_name(&self.name)?;
        if self.panels.len() > 1000 {
            return Err(Error::Invalid(
                "Un projet ne peut pas dépasser 1 000 panneaux.".into(),
            ));
        }
        if self.modified_at < self.created_at {
            return Err(Error::Invalid("Dates du projet incohérentes.".into()));
        }
        let mut ids = std::collections::HashSet::new();
        for panel in &self.panels {
            panel.validate()?;
            if !ids.insert(panel.id) {
                return Err(Error::Invalid("Identifiants de panneaux dupliqués.".into()));
            }
        }
        self.validate_workshop()?;
        Ok(())
    }
}
pub fn timestamp() -> Result<u64, Error> {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|v| v.as_secs())
        .map_err(|_| Error::Invalid("Horloge système invalide.".into()))
}

/// Demonstrates the first manufacturing invariant without exposing a furniture editor yet.
pub fn cabinet_panels(
    width: i64,
    height: i64,
    depth: i64,
    thickness: i64,
    shelves: usize,
) -> Result<Vec<Panel>, Error> {
    for value in [width, height, depth, thickness] {
        validate_dimension(value)?;
    }
    let inner = width - 2 * thickness;
    if inner <= 0 || shelves > 100 {
        return Err(Error::Invalid("Caisson impossible.".into()));
    }
    let mut panels = Vec::new();
    for (name, length, count) in [
        ("Joue", height, 2),
        ("Dessus / dessous", inner, 2),
        ("Étagère", inner, shelves),
    ] {
        for _ in 0..count {
            panels.push(Panel {
                id: Uuid::new_v4(),
                name: name.into(),
                length_um: length,
                width_um: depth,
                thickness_um: thickness,
                position_um: [0, 0, 0],
                orientation: Orientation::Horizontal,
                furniture_id: None,
            });
        }
    }
    Ok(panels)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn decimal_dimensions_are_exact() {
        assert_eq!(parse_mm("18,125").unwrap(), 18125);
        assert_eq!(parse_mm("0.001").unwrap(), 1);
        for invalid in [
            "0",
            "-1",
            "NaN",
            "1e3",
            "1.0001",
            "100001",
            "9223372036854775807",
            "1.2.3",
            "",
        ] {
            assert!(parse_mm(invalid).is_err(), "{invalid}");
        }
    }
    #[test]
    fn resize_is_transactional() {
        let mut panel = Project::new("Test").unwrap().panels.remove(0);
        let before = panel.clone();
        assert!(panel.resize("600", "0", "18").is_err());
        assert_eq!(panel, before);
    }
    #[test]
    fn cabinet_manufacturing_dimensions() {
        let panels = cabinet_panels(600000, 720000, 560000, 18000, 2).unwrap();
        assert_eq!(panels.len(), 6);
        for panel in &panels[..2] {
            assert_eq!(
                (panel.length_um, panel.width_um, panel.thickness_um),
                (720000, 560000, 18000)
            );
        }
        for panel in &panels[2..] {
            assert_eq!(
                (panel.length_um, panel.width_um, panel.thickness_um),
                (564000, 560000, 18000)
            );
        }
        assert!(cabinet_panels(30000, 720000, 560000, 18000, 0).is_err());
    }
    #[test]
    fn rejects_duplicate_ids_and_invalid_names() {
        let mut project = Project::new("Test").unwrap();
        project.panels.push(project.panels[0].clone());
        assert!(project.validate().is_err());
        assert!(Project::new("\n").is_err());
    }
}
