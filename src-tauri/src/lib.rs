// Zen Writer - Tauri Backend Commands
// AI integration and document persistence for the writing app

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};
use thiserror::Error;

// ============================================================================
// Error Handling
// ============================================================================

#[derive(Error, Debug)]
pub enum ZenWriterError {
    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),

    #[error("JSON serialization error: {0}")]
    Json(#[from] serde_json::Error),

    #[error("Document not found: {0}")]
    DocumentNotFound(String),

    #[error("AI service error: {0}")]
    AiService(String),

    #[error("Invalid input: {0}")]
    InvalidInput(String),
}

impl Serialize for ZenWriterError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        serializer.serialize_str(&self.to_string())
    }
}

// ============================================================================
// Data Types
// ============================================================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DocumentData {
    pub id: String,
    pub content: String,
    pub title: String,
    pub updated_at: DateTime<Utc>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CompletionResponse {
    pub suggestion: String,
    pub confidence: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TransformResponse {
    pub transformed_text: String,
    pub explanation: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AnalysisResponse {
    pub analysis: String,
    pub suggestions: Vec<String>,
}

// ============================================================================
// Helper Functions
// ============================================================================

fn get_documents_dir(app: &AppHandle) -> Result<PathBuf, ZenWriterError> {
    let app_data_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| {
            ZenWriterError::Io(std::io::Error::new(
                std::io::ErrorKind::NotFound,
                e.to_string(),
            ))
        })?;

    let docs_dir = app_data_dir.join("documents");

    if !docs_dir.exists() {
        fs::create_dir_all(&docs_dir)?;
    }

    Ok(docs_dir)
}

fn get_document_path(app: &AppHandle, id: &str) -> Result<PathBuf, ZenWriterError> {
    let sanitized_id = id
        .chars()
        .filter(|c| c.is_alphanumeric() || *c == '-' || *c == '_')
        .collect::<String>();

    if sanitized_id.is_empty() {
        return Err(ZenWriterError::InvalidInput(
            "Document ID cannot be empty".to_string(),
        ));
    }

    let docs_dir = get_documents_dir(app)?;
    Ok(docs_dir.join(format!("{}.json", sanitized_id)))
}

fn generate_mock_completion(context: &str) -> String {
    let trimmed = context.trim();

    if trimmed.ends_with("The") || trimmed.ends_with("the") {
        " quick brown fox jumps over the lazy dog.".to_string()
    } else if trimmed.ends_with("Once upon") {
        " a time, in a land far away,".to_string()
    } else if trimmed.ends_with("In conclusion") || trimmed.ends_with("In conclusion,") {
        " the evidence strongly supports the main argument.".to_string()
    } else if trimmed.ends_with('.') || trimmed.ends_with('!') || trimmed.ends_with('?') {
        " Furthermore, this leads us to consider".to_string()
    } else if trimmed.ends_with(',') {
        " and this creates an opportunity for".to_string()
    } else {
        " continues with thoughtful consideration.".to_string()
    }
}

fn apply_mock_transformation(text: &str, instruction: &str) -> (String, String) {
    let instruction_lower = instruction.to_lowercase();

    if instruction_lower.contains("formal") || instruction_lower.contains("professional") {
        (
            format!("It is with great consideration that we present: {}", text),
            "Made the text more formal and professional.".to_string(),
        )
    } else if instruction_lower.contains("casual") || instruction_lower.contains("friendly") {
        (
            format!("Hey, so here's the thing - {}", text.to_lowercase()),
            "Made the text more casual and conversational.".to_string(),
        )
    } else if instruction_lower.contains("shorter") || instruction_lower.contains("concise") {
        let shortened = text.split('.').next().unwrap_or(text).trim().to_string() + ".";
        (
            shortened,
            "Shortened the text to be more concise.".to_string(),
        )
    } else if instruction_lower.contains("longer") || instruction_lower.contains("expand") {
        (
            format!(
                "{} Additionally, this point has significant implications.",
                text
            ),
            "Expanded the text with additional context.".to_string(),
        )
    } else if instruction_lower.contains("bullet") || instruction_lower.contains("list") {
        let bullets = text
            .split('.')
            .filter(|s| !s.trim().is_empty())
            .map(|s| format!("• {}", s.trim()))
            .collect::<Vec<_>>()
            .join("\n");
        (
            bullets,
            "Converted the text into bullet points.".to_string(),
        )
    } else {
        (
            format!("[Transformed: {}]\n{}", instruction, text),
            format!("Applied transformation based on: {}", instruction),
        )
    }
}

fn generate_mock_analysis(content: &str, query: &str) -> (String, Vec<String>) {
    let word_count = content.split_whitespace().count();
    let sentence_count = content
        .chars()
        .filter(|c| *c == '.' || *c == '!' || *c == '?')
        .count()
        .max(1);
    let paragraph_count = content.split("\n\n").count();
    let avg_sentence_length = word_count / sentence_count;

    let query_lower = query.to_lowercase();

    let analysis = if query_lower.contains("summary") || query_lower.contains("summarize") {
        format!(
            "This document contains {} words across {} sentences and {} paragraph(s). \
             Average sentence length: {} words.",
            word_count, sentence_count, paragraph_count, avg_sentence_length
        )
    } else if query_lower.contains("improve") || query_lower.contains("suggestion") {
        format!(
            "Analysis of your {} word document:\n\
             • Average sentence: {} words\n\
             • Paragraphs: {}",
            word_count, avg_sentence_length, paragraph_count
        )
    } else if query_lower.contains("tone") || query_lower.contains("style") {
        "The document maintains a consistent tone. Writing style is informative and balanced."
            .to_string()
    } else {
        format!(
            "Document Stats: {} words, {} sentences, {} paragraphs.\n\
             Query \"{}\": Document provides relevant content.",
            word_count, sentence_count, paragraph_count, query
        )
    };

    let suggestions = vec![
        "Consider adding a stronger opening hook.".to_string(),
        "Break up longer paragraphs for readability.".to_string(),
        "Add transitional phrases between sections.".to_string(),
        "Include specific examples to support key points.".to_string(),
    ];

    (analysis, suggestions)
}

// ============================================================================
// AI Commands
// ============================================================================

#[tauri::command]
async fn complete_text(
    context: String,
    cursor_position: usize,
) -> Result<CompletionResponse, ZenWriterError> {
    if context.is_empty() {
        return Err(ZenWriterError::InvalidInput(
            "Context cannot be empty".to_string(),
        ));
    }

    let text_before_cursor = if cursor_position <= context.len() {
        &context[..cursor_position]
    } else {
        &context
    };

    let suggestion = generate_mock_completion(text_before_cursor);

    Ok(CompletionResponse {
        suggestion,
        confidence: 0.85,
    })
}

#[tauri::command]
async fn transform_text(
    selected_text: String,
    instruction: String,
) -> Result<TransformResponse, ZenWriterError> {
    if selected_text.is_empty() {
        return Err(ZenWriterError::InvalidInput(
            "Selected text cannot be empty".to_string(),
        ));
    }

    if instruction.is_empty() {
        return Err(ZenWriterError::InvalidInput(
            "Instruction cannot be empty".to_string(),
        ));
    }

    let (transformed_text, explanation) = apply_mock_transformation(&selected_text, &instruction);

    Ok(TransformResponse {
        transformed_text,
        explanation: Some(explanation),
    })
}

#[tauri::command]
async fn analyze_document(
    document_content: String,
    query: String,
) -> Result<AnalysisResponse, ZenWriterError> {
    if document_content.is_empty() {
        return Err(ZenWriterError::InvalidInput(
            "Document content cannot be empty".to_string(),
        ));
    }

    if query.is_empty() {
        return Err(ZenWriterError::InvalidInput(
            "Query cannot be empty".to_string(),
        ));
    }

    let (analysis, suggestions) = generate_mock_analysis(&document_content, &query);

    Ok(AnalysisResponse {
        analysis,
        suggestions,
    })
}

// ============================================================================
// Document Persistence Commands
// ============================================================================

#[tauri::command]
async fn save_document(
    app: AppHandle,
    id: String,
    content: String,
    title: String,
) -> Result<bool, ZenWriterError> {
    let doc_path = get_document_path(&app, &id)?;

    let created_at = if doc_path.exists() {
        let existing_content = fs::read_to_string(&doc_path)?;
        let existing_doc: DocumentData = serde_json::from_str(&existing_content)?;
        existing_doc.created_at
    } else {
        Utc::now()
    };

    let document = DocumentData {
        id: id.clone(),
        content,
        title,
        updated_at: Utc::now(),
        created_at,
    };

    let json = serde_json::to_string_pretty(&document)?;
    fs::write(&doc_path, json)?;

    Ok(true)
}

#[tauri::command]
async fn load_document(app: AppHandle, id: String) -> Result<DocumentData, ZenWriterError> {
    let doc_path = get_document_path(&app, &id)?;

    if !doc_path.exists() {
        return Err(ZenWriterError::DocumentNotFound(id));
    }

    let content = fs::read_to_string(&doc_path)?;
    let document: DocumentData = serde_json::from_str(&content)?;

    Ok(document)
}

#[tauri::command]
async fn list_documents(app: AppHandle) -> Result<Vec<DocumentData>, ZenWriterError> {
    let docs_dir = get_documents_dir(&app)?;

    let mut documents = Vec::new();

    for entry in fs::read_dir(&docs_dir)? {
        let entry = entry?;
        let path = entry.path();

        if path.extension().map_or(false, |ext| ext == "json") {
            let content = fs::read_to_string(&path)?;
            if let Ok(doc) = serde_json::from_str::<DocumentData>(&content) {
                documents.push(doc);
            }
        }
    }

    documents.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));

    Ok(documents)
}

#[tauri::command]
async fn delete_document(app: AppHandle, id: String) -> Result<bool, ZenWriterError> {
    let doc_path = get_document_path(&app, &id)?;

    if !doc_path.exists() {
        return Err(ZenWriterError::DocumentNotFound(id));
    }

    fs::remove_file(&doc_path)?;

    Ok(true)
}

// ============================================================================
// Tauri App Entry Point
// ============================================================================

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            complete_text,
            transform_text,
            analyze_document,
            save_document,
            load_document,
            list_documents,
            delete_document,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
