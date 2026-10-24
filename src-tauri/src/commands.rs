#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    name: &'static str,
    version: &'static str,
}

#[tauri::command]
pub fn app_info() -> AppInfo {
    AppInfo {
        name: env!("CARGO_PKG_NAME"),
        version: env!("CARGO_PKG_VERSION"),
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn metadata_matches_frontend_contract() -> Result<(), serde_json::Error> {
        let payload = serde_json::to_value(super::app_info())?;
        assert_eq!(payload["name"], "silksong-tracker-app");
        assert_eq!(payload["version"], env!("CARGO_PKG_VERSION"));
        Ok(())
    }
}
