//! Explicit, fixed external destinations. No caller-supplied URL reaches a process.
use std::process::{Command, Stdio};

fn destination(id: &str) -> Result<&'static str, &'static str> {
    match id {
        "project" => Ok("https://github.com/blackb0x3/silksong-tracker-app"),
        "issues" => Ok("https://github.com/blackb0x3/silksong-tracker-app/issues"),
        "wiki" => Ok("https://hollowknight.wiki/w/Hollow_Knight:_Silksong"),
        "catalog" => Ok("https://github.com/Br3zzly/silksong-completionist"),
        _ => Err("invalid_reference"),
    }
}

fn browser_command(url: &'static str) -> Command {
    #[cfg(target_os = "windows")]
    {
        let mut command = Command::new("rundll32.exe");
        command.args(["url.dll,FileProtocolHandler", url]);
        command
    }
    #[cfg(target_os = "macos")]
    {
        let mut command = Command::new("/usr/bin/open");
        command.arg(url);
        command
    }
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        let mut command = Command::new("xdg-open");
        command.arg(url);
        command
    }
}

#[tauri::command]
pub async fn open_reference(id: String) -> Result<(), &'static str> {
    let url = destination(&id)?;
    tauri::async_runtime::spawn_blocking(move || {
        let status = browser_command(url)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .status()
            .map_err(|_| "browser_unavailable")?;
        if status.success() {
            log::info!("{{\"event\":\"reference_browser_requested\"}}");
            Ok(())
        } else {
            Err("browser_unavailable")
        }
    })
    .await
    .map_err(|_| "browser_unavailable")?
}

#[cfg(test)]
mod tests {
    use super::{browser_command, destination};

    #[test]
    fn only_known_symbolic_ids_are_accepted() {
        for id in ["project", "issues", "wiki", "catalog"] {
            assert!(destination(id).is_ok());
        }
        for value in [
            "",
            "Project",
            "wiki/../../",
            "https://example.com",
            "javascript:alert(1)",
            "file:///tmp/save",
            "wiki;calc.exe",
            "wiki\n",
        ] {
            assert_eq!(destination(value), Err("invalid_reference"));
        }
    }

    #[test]
    fn browser_receives_one_fixed_url_argument_without_a_shell() -> Result<(), &'static str> {
        let url = destination("wiki")?;
        let command = browser_command(url);
        let arguments: Vec<_> = command.get_args().collect();
        assert_eq!(arguments.last().and_then(|arg| arg.to_str()), Some(url));
        assert_ne!(command.get_program(), "sh");
        assert_ne!(command.get_program(), "cmd.exe");
        #[cfg(target_os = "windows")]
        assert_eq!(arguments.len(), 2);
        #[cfg(not(target_os = "windows"))]
        assert_eq!(arguments.len(), 1);
        Ok(())
    }
}
