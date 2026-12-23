use tauri::{LogicalSize, Manager, Size};

#[tauri::command]
fn set_mini_widget_mode(app: tauri::AppHandle, enabled: bool) -> Result<bool, String> {
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| "Main window not found".to_string())?;

    if enabled {
        window
            .set_size(Size::Logical(LogicalSize::new(380.0, 440.0)))
            .map_err(|e| e.to_string())?;
        window
            .set_always_on_top(true)
            .map_err(|e| e.to_string())?;
    } else {
        window
            .set_always_on_top(false)
            .map_err(|e| e.to_string())?;
        window
            .set_size(Size::Logical(LogicalSize::new(1220.0, 840.0)))
            .map_err(|e| e.to_string())?;
        let _ = window.center();
    }

    Ok(enabled)
}

#[tauri::command]
fn set_always_on_top(app: tauri::AppHandle, always_on_top: bool) -> Result<bool, String> {
    let window = app
        .get_webview_window("main")
        .ok_or_else(|| "Main window not found".to_string())?;
    window
        .set_always_on_top(always_on_top)
        .map_err(|e| e.to_string())?;
    Ok(always_on_top)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            set_mini_widget_mode,
            set_always_on_top
        ])
        .run(tauri::generate_context!())
        .expect("error while running cyber-temple tauri application");
}
