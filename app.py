import os
import re
import urllib.parse
import xml.etree.ElementTree as ET
from datetime import datetime
import requests
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache for feed data
_cached_data = None
_last_fetch_time = None

def clean_html_tags(text):
    """Utility to strip basic HTML tags for text previews."""
    clean = re.compile('<.*?>')
    return re.sub(clean, '', text)

def parse_release_feed(xml_content):
    """
    Parses the Atom feed XML and splits combined daily entry contents
    into individual, type-categorized update items.
    """
    try:
        root = ET.fromstring(xml_content)
    except ET.ParseError as e:
        print(f"XML Parse Error: {e}")
        return []

    # Atom namespace
    namespaces = {'atom': 'http://www.w3.org/2005/Atom'}
    
    entries = []
    
    for entry in root.findall('atom:entry', namespaces):
        # The title contains the date string (e.g., "June 15, 2026")
        date_str = entry.find('atom:title', namespaces)
        date_str = date_str.text.strip() if date_str is not None else "Unknown Date"
        
        # Unique ID of the day's entry
        entry_id = entry.find('atom:id', namespaces)
        entry_id = entry_id.text.strip() if entry_id is not None else ""
        
        # Link to full release notes
        link_elem = entry.find('atom:link', namespaces)
        link = ""
        if link_elem is not None:
            link = link_elem.attrib.get('href', '')
            
        content_elem = entry.find('atom:content', namespaces)
        content_html = content_elem.text if content_elem is not None else ""
        
        # Split the HTML content by <h3> headers to isolate individual updates
        # e.g., <h3>Feature</h3> <p>...</p> <h3>Issue</h3> <p>...</p>
        parts = re.split(r'<h3>', content_html)
        
        item_index = 0
        for part in parts:
            if not part.strip():
                continue
            
            # Split the part into update type (Feature, Issue, Breaking, etc.) and update body
            sub_parts = part.split('</h3>', 1)
            if len(sub_parts) == 2:
                update_type = sub_parts[0].strip()
                update_body = sub_parts[1].strip()
            else:
                update_type = "Update"
                update_body = part.strip()
                
            # Create a unique, stable ID for this sub-item
            slug = re.sub(r'[^a-zA-Z0-9]', '_', f"{date_str}_{update_type}_{item_index}")
            unique_id = f"item_{slug}"
            
            # Extract plain text for sharing / tweeting
            plain_text_body = clean_html_tags(update_body).strip()
            # Compress spaces
            plain_text_body = re.sub(r'\s+', ' ', plain_text_body)
            
            entries.append({
                "id": unique_id,
                "date": date_str,
                "type": update_type,
                "body_html": f"<h3>{update_type}</h3>{update_body}" if "h3" not in update_body.lower() else update_body,
                "plain_text": plain_text_body,
                "link": link,
                "original_entry_id": entry_id
            })
            item_index += 1
            
    return entries

def get_feed_data(force_refresh=False):
    """
    Fetches release notes feed and caches it.
    """
    global _cached_data, _last_fetch_time
    
    now = datetime.now()
    # Simple 10-minute cache to avoid rate limits/heavy loading, unless force-refreshed
    if not force_refresh and _cached_data and _last_fetch_time and (now - _last_fetch_time).total_seconds() < 600:
        return _cached_data, False
        
    try:
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        
        # Ensure we parse with UTF-8
        response.encoding = 'utf-8'
        parsed_entries = parse_release_feed(response.text)
        
        if parsed_entries:
            _cached_data = parsed_entries
            _last_fetch_time = now
            return _cached_data, True
        else:
            # Fallback to cache if parsing failed
            if _cached_data:
                return _cached_data, False
            raise ValueError("No entries found or failed to parse feed.")
            
    except Exception as e:
        print(f"Error fetching feed: {e}")
        # Return cached version if available
        if _cached_data:
            return _cached_data, False
        raise e

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/feed")
def api_feed():
    force_refresh = request.args.get("refresh", "false").lower() == "true"
    try:
        entries, is_new = get_feed_data(force_refresh=force_refresh)
        return jsonify({
            "status": "success",
            "count": len(entries),
            "updated_at": _last_fetch_time.strftime("%Y-%m-%d %H:%M:%S") if _last_fetch_time else "Never",
            "from_cache": not is_new,
            "entries": entries
        })
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

if __name__ == "__main__":
    app.run(debug=True, port=5000)
