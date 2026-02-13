# Chainmail Finder

Find chainmail armor near your current location! This app shows museums, shops, and Renaissance fairs where you can find medieval chainmail.

## Features

- **Interactive map** showing chainmail locations worldwide
- **"Find Near Me"** button to locate chainmail closest to you
- **Filter by:**
  - Type (museums, shops, Renaissance fairs)
  - Quality (1-5 stars based on battle-readiness)
  - Difficulty to attain (Easy/Medium/Hard)
- **Detailed info** for each location including descriptions and websites
- **User submissions** - let visitors submit new chainmail locations

## How to Put This Online (FREE!)

The easiest way to put this online is using **Netlify**. Here's how:

### Step 1: Create a Netlify Account (Free)
1. Go to [netlify.com](https://www.netlify.com)
2. Click "Sign Up" and create a free account (you can use your email or sign in with GitHub/Google)

### Step 2: Upload Your Files
1. Once logged in, you'll see your Netlify dashboard
2. Look for the area that says "Drag and drop your site output folder here"
3. Open Finder on your Mac
4. Navigate to the `chainmail-finder` folder (it's in your home folder)
5. **Drag the entire `chainmail-finder` folder** onto the Netlify drop zone

### Step 3: Done!
- Netlify will give you a random URL like `happy-unicorn-123456.netlify.app`
- Your site is now live! Share that link with anyone
- You can change the URL to something nicer (like `chainmail-finder.netlify.app`) in site settings

## Alternative: GitHub Pages (Also Free)

If you have a GitHub account:

1. Create a new repository on GitHub
2. Upload all files from the `chainmail-finder` folder
3. Go to Settings > Pages
4. Select "main" branch and save
5. Your site will be live at `yourusername.github.io/repositoryname`

## Files in This Project

- `index.html` - The main page structure
- `style.css` - All the styling (colors, layout, etc.)
- `app.js` - The code that makes everything work
- `data.js` - The list of chainmail locations

## Adding More Chainmail Locations

To add new locations, edit `data.js` and add entries following this format:

```javascript
{
  id: 21,  // Use the next available number
  name: "Location Name",
  type: "museum",  // or "shop" or "fair"
  address: "Full Address Here",
  lat: 40.7128,   // Latitude (get from Google Maps)
  lng: -74.0060,  // Longitude (get from Google Maps)
  quality: 4,     // 1-5 stars
  difficulty: "Medium",  // "Easy", "Medium", or "Hard"
  description: "Description of the chainmail here...",
  website: "https://example.com",
  imageUrl: "https://example.com/image.jpg"
}
```

## Getting Coordinates (Latitude/Longitude)

1. Go to Google Maps
2. Find the location
3. Right-click on the exact spot
4. The coordinates will appear at the top of the menu
5. Click to copy them

## Need Help?

If you're stuck, search YouTube for "how to deploy a website on Netlify" - there are many beginner-friendly tutorials!
