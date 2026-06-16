# BigQuery Release Hub & Tweet Station

A premium, modern developer dashboard to explore, search, and filter the latest Google Cloud BigQuery release notes. It features real-time keyword searching, categorization filtering, multi-item card selection, and an integrated tweet composer with native dialog modals to draft and publish updates directly to X (Twitter).

---

## 🚀 Key Features

* **Granular Release Feed**: Feeds are fetched from the official Google Cloud BigQuery RSS feed and split dynamically into individual updates rather than packed day-blocks.
* **Instant Filtering & Live Search**: Client-side keyword search matching text content and category types instantly.
* **Category Tagging**: Updates are badged and color-coded by type: *Features*, *Changes*, *Breaking*, *Issues*, and *Announcements*.
* **Interactive Selection**: Toggle selection on single or multiple update cards to compile a custom multi-update digest.
* **Modern Compose Dialog**: Powered by the native HTML `<dialog>` element, featuring `@starting-style` transitions for entering and exiting the top layer, and manual light-dismiss boundary fallbacks for older browsers.
* **Smart Performance Caching**: In-memory caching for up to 10 minutes on the Flask server prevents rate limiting, with client-side force-sync capabilities.
* **Aesthetic Dark Theme**: Premium styling utilizing Outfitters and Inter typography, subtle gradients, and glassmorphism elements.

---

## 📁 Project Structure

```
├── app.py                  # Flask backend app (feed fetching, XML parser, API)
├── requirements.txt        # Python library dependencies
├── .gitignore              # Ignored files (venv, caches, logs, system files)
├── templates/
│   └── index.html          # Semantic HTML layout & Native Dialog modal
└── static/
    ├── css/
    │   └── style.css       # Design system, theme colors, CSS animations
    └── js/
        └── app.js          # Client-side routing, selection pools, X sharing
```

---

## 🛠️ Installation & Setup

### Prerequisites
* Python 3.10+ installed.
* Standard `pip` and `venv` tools.

### Setup Instructions

1. **Clone or Navigate to the Directory**:
   ```bash
   cd /Users/sandhyabantiduttaborah/agy-cli-projects
   ```

2. **Set Up Python Virtual Environment**:
   ```bash
   python3 -m venv venv
   ```

3. **Activate the Virtual Environment**:
   * **macOS / Linux**:
     ```bash
     source venv/bin/activate
     ```
   * **Windows**:
     ```cmd
     .\venv\Scripts\activate
     ```

4. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

---

## 💻 Running the App

To start the Flask development server:

```bash
python app.py
```

* The app will spin up in debug mode.
* Open your browser and navigate to **`http://127.0.0.1:5000`** to interact with the feed.

---

## 🔗 Architecture & Walkthroughs

For a detailed analysis of the server/client breakdown and sequence diagrams of requests/responses, refer to the local architecture guide:
* [project_architecture.md](file:///Users/sandhyabantiduttaborah/.gemini/antigravity-cli/brain/a30c452f-a137-4796-ae4e-31746533d6c2/project_architecture.md)
