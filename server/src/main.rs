use actix_web::http::header::LOCATION;
use actix_web::{App, HttpResponse, HttpServer, Responder, web};
use rand::distr::Alphanumeric;
use rand::{RngExt, rng};
use rusqlite::{Connection, params};
use serde::{Deserialize, Serialize};
use std::sync::Mutex;

struct AppState {
    db: Mutex<Connection>,
}

#[derive(Serialize, Deserialize)]
struct StatusResponse {
    message: String,
    content: Option<FormData>,
    token: Option<String>,
}

#[derive(Serialize, Deserialize)]
struct FormData {
    content: String,
}

async fn submit(content: web::Form<FormData>, data: web::Data<AppState>) -> impl Responder {
    let token: String = rng()
        .sample_iter(&Alphanumeric)
        .take(10)
        .map(char::from)
        .collect();

    let conn = data.db.lock().unwrap();
    conn.execute(
        "INSERT INTO pastes (token, content) VALUES (?, ?)",
        params![&token, &content.content],
    )
    .expect("Failed to insert into database");

    let response = StatusResponse {
        message: String::from("Fetched Successfully"),
        content: None,
        token: Some(token.clone())
    };

    HttpResponse::SeeOther()
        .append_header((LOCATION, format!("/paste/{}", token)))
        .json(response)
}

async fn get_paste(token: web::Path<String>, data: web::Data<AppState>) -> impl Responder {
    let conn = data.db.lock().unwrap();
    let content = conn
        .query_row(
            "SELECT content FROM pastes WHERE token = ?",
            params![token.to_string()],
            |row| row.get::<_, String>(0),
        )
        .unwrap_or_else(|_| "Paste not found".to_string());

    let response = StatusResponse {
        message: String::from("Fetched Successfully"),
        content: Some(FormData { content }),
        token: None
    };

    HttpResponse::Ok().json(response)
}

async fn index() -> &'static str {
    "This is ConnAIR Server"
}

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    let db = Connection::open("pastes.db").expect("Failed to open database");
    db.execute(
        "CREATE TABLE IF NOT EXISTS pastes (token TEXT PRIMARY KEY, content TEXT)",
        params![],
    )
    .expect("Failed to create table");

    let app_state = web::Data::new(AppState { db: Mutex::new(db) });

    HttpServer::new(move || {
        App::new()
            .app_data(app_state.clone())
            .route("/", web::get().to(index))
            .route("/submit", web::post().to(submit))
            .route("/paste/{token}", web::get().to(get_paste))
    })
    .bind("127.0.0.1:8080")?
    .run()
    .await?;

    Ok(())
}
