# RAG Docs

A complete, full-stack Retrieval-Augmented Generation (RAG) application that allows users to upload PDF documents, index them into a vector database and chat with them.

---

## 🏗️ Architecture

```mermaid
graph TD
    User([User / Browser])
    
    subgraph Frontend [Next.js App Router]
        UI[React UI / shadcn]
        SDK[Vercel AI SDK / useChat]
        RouteHandler[Next.js API Route /api/chat]
    end
    
    subgraph Backend [FastAPI]
        API[FastAPI Endpoints]
        Parser[PyMuPDF Text Extractor]
        Chunker[Text Chunker]
        Chroma[(ChromaDB Vector Store)]
    end
    
    subgraph External [OpenAI Cloud]
        EmbedAPI[Embeddings API]
        ChatAPI[Chat Completions API]
    end

    User -->|1. Upload PDF| UI
    UI -->|2. POST /upload| API
    API -->|3. Extract Text| Parser
    API -->|4. Chunk & Embed| EmbedAPI
    API -->|5. Store Vectors| Chroma
    
    User -->|6. Ask Question| SDK
    SDK -->|7. POST /api/chat| RouteHandler
    RouteHandler -->|8. Query /search| API
    API -->|9. Get Context| Chroma
    RouteHandler -->|10. Stream Chat Prompt| ChatAPI
    ChatAPI -->|11. Stream Text Response| User
```

---

## ✨ Features

- **Smart PDF Ingestion:** Upload any standard text-based PDF. The backend extracts text using PyMuPDF, chunks it with user-defined size and overlap, and indexes it into ChromaDB.
- **Semantic Search & Retrieval:** Query the `/search` endpoint to retrieve relevant chunks of context based on cosine similarity scores using OpenAI's `text-embedding-3-small` embeddings.
- **Streamed Context-Aware Chat:** Converse with documents in real-time. The Next.js API handler retrieves ChromaDB context chunks from the backend and pipes a streamed response from OpenAI directly to the browser using the **Vercel AI SDK**.
- **Modern Dark UI:** A Dark-themed user interface built using Tailwind CSS v4, shadcn/ui components.
- **Document Filtering:** Narrow down chats to search specific documents, or query the entire indexed corpus.

---

## 🛠️ Tech Stack

### Backend
- **FastAPI:** High-performance, asynchronous web framework for Python.
- **ChromaDB:** Developer-focused vector database for storing embeddings and document metadata.
- **PyMuPDF:** Fast PDF document text extractor.
- **OpenAI Python SDK:** Used for generating vector embeddings.

### Frontend
- **Next.js 16 (App Router):** Modern React framework for SSR and API Route handlers.
- **Vercel AI SDK:** Streamlined client-side hook integration (`useChat`) and edge-ready streaming.
- **Tailwind CSS v4:** Utility-first CSS framework for fast, responsive UI layout.
- **Shadcn UI + Radix UI:** Premium accessible unstyled primitives styled with Tailwind.

---

## 📁 Repository Structure

```text
rag-docs/
├── app/                      # FastAPI Python Backend
│   ├── config.py             # App settings (Env variables validation)
│   ├── main.py               # API Router and endpoint schemas
│   ├── pdf_utils.py          # PDF text extraction & chunking algorithms
│   └── vector_store.py       # ChromaDB interactions and embedding creation
├── frontend/                 # Next.js Frontend
│   ├── app/                  # Next.js App Router (layout, globals.css, and pages)
│   │   └── api/chat/route.ts # Next.js API Route for orchestrating RAG streams
│   ├── components/           # UI Components (Sidebar, Chat interface, PDF Upload)
│   │   └── ui/               # shadcn/ui shared primitives (Button, Input, Card, etc.)
│   └── lib/                  # Frontend utilities
├── requirements.txt          # Python dependencies
└── README.md                 # Project documentation
```

---

## 🚀 Getting Started

### 1. Prerequisites
- Python 3.10+
- Node.js 18+ & `pnpm` (or `npm`)
- OpenAI API Key

---

### 2. Backend Setup
1. Navigate to the root directory and create a virtual environment:
   ```bash
   python -m venv venv
   # Activate virtualenv
   venv\Scripts\activate       # Windows
   source venv/bin/activate    # Linux/macOS
   ```
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Create your configuration environment file:
   ```bash
   copy .env.example .env     # Windows
   cp .env.example .env       # Linux/macOS
   ```
4. Edit the `.env` file to insert your `OPENAI_API_KEY`.
5. Start the FastAPI server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
   *The interactive API documentation will be available at [http://localhost:8000/docs](http://localhost:8000/docs).*

---

### 3. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   pnpm install   # or npm install
   ```
3. Configure environment variables in `frontend/.env.local`:
   ```env
   OPENAI_API_KEY=your-openai-api-key-here
   NEXT_PUBLIC_API_URL=http://localhost:8000
   ```
4. Start the Next.js development server:
   ```bash
   pnpm dev       # or npm run dev
   ```
   *Open [http://localhost:3000](http://localhost:3000) to view the application in your browser.*

---

## 🔌 API Endpoints

### `POST /upload`
Uploads a PDF, chunks the extracted text, generates vector embeddings, and indexes them in ChromaDB.
- **Request:** Multi-part form-data with key `file` containing the `.pdf`.
- **Response:**
  ```json
  {
    "filename": "document.pdf",
    "chunks_indexed": 42,
    "message": "Successfully indexed 42 chunks from 'document.pdf'."
  }
  ```

### `GET /documents`
Lists all unique document filenames indexed in ChromaDB.
- **Response:**
  ```json
  {
    "documents": ["architecture-spec.pdf", "user-manual.pdf"]
  }
  ```

### `POST /search`
Retrieves relevant text chunks matching a text query from ChromaDB.
- **Request Body:**
  ```json
  {
    "message": "What is the chunk size?",
    "top_k": 5,
    "sources": ["document.pdf"]
  }
  ```
- **Response:**
  ```json
  {
    "context": [
      {
        "document": "Chunk size determines the max characters...",
        "source": "document.pdf",
        "score": 0.82
      }
    ],
    "sources": ["document.pdf"]
  }
  ```

### `GET /health`
Validates that the API is up and counts the number of indexed chunks currently in ChromaDB.

---

## ⚙️ Configuration (.env)

The backend configuration is managed in `app/config.py` using Pydantic:

| Variable | Default Value | Description |
|---|---|---|
| `OPENAI_API_KEY` | — | **Required.** Your OpenAI API key for generating embeddings and chats. |
| `CHROMA_PERSIST_DIR` | `./chroma_data` | Directory where ChromaDB indexes vector collections. |
| `EMBEDDING_MODEL` | `text-embedding-3-small` | OpenAI model used for text vectorization. |
| `OPENAI_MODEL` | `gpt-5.4-mini` | OpenAI LLM used to compile responses. |
| `CHUNK_SIZE` | `500` | Target character length for each document chunk. |
| `CHUNK_OVERLAP` | `50` | Character overlap between subsequent chunks. |
