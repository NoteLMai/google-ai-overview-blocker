# Google AI Overview Blocker

A lightweight Chrome extension that allows you to hide Google's AI Overview feature in search results with a single click.

## Features

- **One-click toggle**: Click the extension icon to instantly hide or show AI Overview content
- **Visual indicator**: Extension icon displays a red slash when blocking is active
- **Optional AI Mode tab hiding**: Right-click the extension icon to also hide the "AI Mode" navigation tab
- **Dynamic content detection**: Automatically handles dynamically loaded AI Overview content
- **Persistent settings**: Your preferences are saved and persist across browser sessions

## Installation

### From Source

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in the top right)
4. Click "Load unpacked"
5. Select the extension directory

## Usage

### Basic Usage

- **Left-click the extension icon**: Toggle AI Overview blocking on/off
  - When enabled: Icon shows a red slash indicator
  - When disabled: Icon returns to normal appearance

### Advanced Options

- **Right-click the extension icon**: Access context menu
  - Check "Also hide 'AI Mode' tab" to hide the AI Mode navigation tab in search results

## How It Works

The extension uses multiple detection methods to identify and hide AI Overview content:

1. **CSS Selector Matching**: Targets specific Google search result containers and AI Overview elements
2. **Text Content Detection**: Identifies AI Overview blocks by searching for "AI Overview" text
3. **DOM Mutation Observer**: Monitors page changes to handle dynamically loaded content
4. **Multiple Pass Detection**: Runs detection at various intervals to catch late-loading content

## Technical Details

- **Manifest Version**: 3
- **Permissions**: 
  - `storage`: Save user preferences
  - `activeTab`: Access current tab content
  - `contextMenus`: Create right-click menu
  - `host_permissions`: Access Google search pages

## Files Structure

```
google-ai-overview-blocker/
├── manifest.json       # Extension configuration
├── background.js       # Service worker for icon and settings management
├── content.js          # Content script for hiding AI Overview
├── styles.css          # CSS for hidden elements
├── icons/              # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md           # This file
```

## Browser Compatibility

- Chrome (Manifest V3)
- Edge (Chromium-based)
- Other Chromium-based browsers

## Privacy

This extension:
- Only runs on Google search pages (`https://*.google.com/search*`)
- Does not collect or transmit any data
- All settings are stored locally in your browser
- Does not require internet access beyond loading Google search pages

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is open source and available under the MIT License.

## Version

Current version: 1.1.0

## Support

If you encounter any issues or have feature requests, please open an issue on GitHub.
