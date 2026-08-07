use actix_cors::Cors;
use actix_web::http::header::{CONTENT_TYPE, LOCATION};
use actix_web::{App, HttpResponse, HttpServer, Responder, web};
use rand::distr::Alphanumeric;
use rand::{RngExt, rng};
use rusqlite::{Connection, params};
use serde::{Deserialize, Serialize};
use std::env;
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

#[derive(Serialize)]
struct PasteItem {
    content: String,
    token: String,
}

#[derive(Serialize)]
struct PasteAllResponse {
    message: String,
    data: Vec<PasteItem>,
}

async fn submit(content: web::Json<FormData>, data: web::Data<AppState>) -> impl Responder {
    let token: String = rng()
        .sample_iter(&Alphanumeric)
        .take(10)
        .map(char::from)
        .collect();

    let content = content.into_inner();

    let conn = data.db.lock().unwrap();
    conn.execute(
        "INSERT INTO pastes (token, content) VALUES (?, ?)",
        params![&token, &content.content],
    )
    .expect("Failed to insert into database");

    let response = StatusResponse {
        message: String::from("Fetched Successfully"),
        content: None,
        token: Some(token.clone()),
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
        token: None,
    };

    HttpResponse::Ok().json(response)
}

async fn get_all_paste(data: web::Data<AppState>) -> impl Responder {
    let conn = data.db.lock().unwrap();
    let mut stmt = conn.prepare("SELECT content, token FROM pastes").unwrap();

    let pastes_list: Vec<PasteItem> = stmt
        .query_map(params![], |row| {
            Ok(PasteItem {
                content: row.get::<_, String>(0)?,
                token: row.get::<_, String>(1)?,
            })
        })
        .unwrap()
        .filter_map(|res| res.ok())
        .collect();

    let response = PasteAllResponse {
        message: String::from("Fetched Successfully"),
        data: pastes_list,
    };

    HttpResponse::Ok().json(response)
}

async fn delete_paste(token: web::Path<String>, data: web::Data<AppState>) -> impl Responder {
    let conn = data.db.lock().unwrap();
    let rows_affected = conn
        .execute(
            "DELETE FROM pastes WHERE token = ?",
            params![token.to_string()],
        )
        .unwrap_or(0);

    let message = if rows_affected > 0 {
        "Paste deleted successfully".to_string()
    } else {
        "Paste not found".to_string()
    };

    let response = StatusResponse {
        message: message.to_string(),
        content: None,
        token: None,
    };

    HttpResponse::Ok().json(response)
}

async fn index() -> &'static str {
    "This is ConnAIR Server"
}

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    dotenvy::dotenv().expect("Failed to load .env file");

    let db = Connection::open("pastes.db").expect("Failed to open database");
    db.execute(
        "CREATE TABLE IF NOT EXISTS pastes (token TEXT PRIMARY KEY, content TEXT)",
        params![],
    )
    .expect("Failed to create table");

    let client_url = env::var("CLIENT_URL").expect("CLIENT_URL environment variable must be set");
    let port = env::var("PORT")
        .unwrap_or_else(|_| "8080".to_string())
        .parse::<u16>()
        .expect("PORT must be a valid number");
    let process = env::var("PROCESS").expect("PROCESS environment variable must be set");
    let server_host = if process == "dev" {
        "127.0.0.1"
    } else {
        "0.0.0.0"
    };

    let app_state = web::Data::new(AppState { db: Mutex::new(db) });

    HttpServer::new(move || {
        let cors = Cors::default()
            .allowed_origin(&client_url)
            .allowed_methods(vec!["GET", "POST", "DELETE"])
            .allowed_headers(vec![LOCATION, CONTENT_TYPE])
            .max_age(3600);

        App::new()
            .wrap(cors)
            .app_data(app_state.clone())
            .route("/", web::get().to(index))
            .route("/submit", web::post().to(submit))
            .route("/all-pastes", web::get().to(get_all_paste))
            .route("/paste/{token}", web::get().to(get_paste))
            .route("/paste/{token}", web::delete().to(delete_paste))
    })
    .bind((server_host, port))?
    .run()
    .await?;

    Ok(())
}
