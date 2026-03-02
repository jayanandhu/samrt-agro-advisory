# 📤 How to Push LeafLogics to GitHub

Follow these steps to share your project on GitHub.

## Step 1: Install Git

If Git is not installed on your system:

1. Download Git from: https://git-scm.com/download/win
2. Install with default settings
3. Restart your terminal/PowerShell

To verify installation:
```bash
git --version
```

## Step 2: Configure Git (First Time Only)

```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

## Step 3: Create GitHub Repository

1. Go to https://github.com and sign in
2. Click the **"+"** icon in the top right → **"New repository"**
3. Repository settings:
   - **Name**: `leaflogics` (or your preferred name)
   - **Description**: "AI-powered rice plant nutrient deficiency detection system"
   - **Visibility**: Choose Public or Private
   - **DON'T** initialize with README, .gitignore, or license (we already have these)
4. Click **"Create repository"**

## Step 4: Initialize and Push Your Project

Open PowerShell in your project folder and run:

```bash
# Navigate to your project (if not already there)
cd "c:\Users\jayan\OneDrive\Desktop\leaflogics"

# Initialize Git repository
git init

# Add all files (respecting .gitignore)
git add .

# Create first commit
git commit -m "Initial commit: LeafLogics AI application"

# Add your GitHub repository as remote
# Replace YOUR_USERNAME and YOUR_REPO_NAME with your actual values
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git

# Push to GitHub
git branch -M main
git push -u origin main
```

## Step 5: Enter GitHub Credentials

When prompted:
- **Username**: Your GitHub username
- **Password**: Use a **Personal Access Token** (not your password)

### Creating a Personal Access Token:
1. Go to GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Click "Generate new token (classic)"
3. Give it a name like "LeafLogics"
4. Select scopes: Check **"repo"** (full control of private repositories)
5. Click "Generate token"
6. **Copy the token** (you won't see it again!)
7. Use this token as your password when pushing

## Alternative: Using GitHub Desktop

If you prefer a GUI:

1. Download GitHub Desktop: https://desktop.github.com/
2. Install and sign in
3. Click **"Add"** → **"Add existing repository"**
4. Browse to `c:\Users\jayan\OneDrive\Desktop\leaflogics`
5. Click **"Publish repository"**
6. Follow the prompts

## What Gets Uploaded?

✅ **Included:**
- All source code (Python, JavaScript)
- Configuration files
- Documentation (README.md, RUN_DEMO.md)
- .gitignore file

❌ **Excluded (due to .gitignore):**
- node_modules/
- __pycache__/
- venv/
- *.h5 (model files - too large)
- rice_plant_lacks_nutrients/ (dataset - too large)
- backend/uploads/
- .env files (secrets)
- *.zip files

## After Publishing

Your repository will be available at:
```
https://github.com/YOUR_USERNAME/YOUR_REPO_NAME
```

### Add Topics (Optional):
1. Go to your repository on GitHub
2. Click the gear icon next to "About"
3. Add topics: `machine-learning`, `agriculture`, `react`, `fastapi`, `tensorflow`, `ai`, `computer-vision`

### Update Repository Description:
Add this as your repository description:
```
🌾 AI-powered application for detecting nutrient deficiencies in rice plants using deep learning and providing intelligent treatment recommendations
```

## Updating Your Repository Later

After making changes to your code:

```bash
# Check what files changed
git status

# Add all changes
git add .

# Commit with a message
git commit -m "Description of your changes"

# Push to GitHub
git push
```

## Troubleshooting

### "git is not recognized"
- Install Git from https://git-scm.com/download/win
- Restart PowerShell

### "Authentication failed"
- Use Personal Access Token instead of password
- Make sure token has "repo" permissions

### "Large files warning"
- Model files and datasets are already in .gitignore
- If you get warnings, the files should already be excluded

### "Remote already exists"
```bash
git remote remove origin
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
```

## Need Help?

- Git Documentation: https://git-scm.com/doc
- GitHub Guides: https://guides.github.com/
- Contact support: https://support.github.com/

---

**Ready to share your project!** 🚀
