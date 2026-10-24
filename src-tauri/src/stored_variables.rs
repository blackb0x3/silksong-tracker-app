const SERVICE: &str = "io.github.blackb0x3.silksong-tracker-app.stored-variables";

#[derive(Debug, PartialEq, serde::Serialize)]
#[serde(rename_all = "snake_case")]
pub enum StoredVariableError {
    InvalidName,
    InvalidValue,
    KeychainUnavailable,
}

fn validate_name(name: &str) -> Result<(), StoredVariableError> {
    if name.is_empty()
        || name.len() > 64
        || !name
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || b"_.-".contains(&byte))
    {
        return Err(StoredVariableError::InvalidName);
    }
    Ok(())
}

fn validate_value(value: &str) -> Result<(), StoredVariableError> {
    if value.encode_utf16().count() > 1024 {
        return Err(StoredVariableError::InvalidValue);
    }
    Ok(())
}

fn keychain_error(_error: keyring::Error) -> StoredVariableError {
    log::warn!(target: "stored_variables", "{{\"event\":\"keychain_operation_failed\"}}");
    StoredVariableError::KeychainUnavailable
}

fn entry(name: &str) -> Result<keyring::Entry, StoredVariableError> {
    validate_name(name)?;
    keyring::Entry::new(SERVICE, name).map_err(keychain_error)
}

#[tauri::command]
pub fn get_stored_variable(name: String) -> Result<Option<String>, StoredVariableError> {
    match entry(&name)?.get_password() {
        Ok(value) => Ok(Some(value)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(error) => Err(keychain_error(error)),
    }
}

#[tauri::command]
pub fn set_stored_variable(name: String, value: String) -> Result<(), StoredVariableError> {
    validate_value(&value)?;
    entry(&name)?.set_password(&value).map_err(keychain_error)
}

#[tauri::command]
pub fn delete_stored_variable(name: String) -> Result<(), StoredVariableError> {
    match entry(&name)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(error) => Err(keychain_error(error)),
    }
}

#[cfg(test)]
mod tests {
    use super::{StoredVariableError, validate_name, validate_value};

    #[test]
    fn accepts_bounded_names_and_values() {
        assert_eq!(validate_name("example.variable-1"), Ok(()));
        assert_eq!(validate_name(&"a".repeat(64)), Ok(()));
        assert_eq!(validate_value(""), Ok(()));
        assert_eq!(validate_value(&"a".repeat(1024)), Ok(()));
    }

    #[test]
    fn rejects_invalid_names_and_oversized_values() {
        for name in ["", "../secret", "with space", "é"] {
            assert_eq!(validate_name(name), Err(StoredVariableError::InvalidName));
        }
        assert_eq!(
            validate_name(&"a".repeat(65)),
            Err(StoredVariableError::InvalidName)
        );
        assert_eq!(
            validate_value(&"a".repeat(1025)),
            Err(StoredVariableError::InvalidValue)
        );
        assert_eq!(
            validate_value(&"🦋".repeat(513)),
            Err(StoredVariableError::InvalidValue)
        );
    }

    #[test]
    fn errors_serialize_as_safe_codes() -> Result<(), serde_json::Error> {
        for (error, code) in [
            (StoredVariableError::InvalidName, "invalid_name"),
            (StoredVariableError::InvalidValue, "invalid_value"),
            (
                StoredVariableError::KeychainUnavailable,
                "keychain_unavailable",
            ),
        ] {
            assert_eq!(serde_json::to_value(error)?, code);
        }
        Ok(())
    }
}
