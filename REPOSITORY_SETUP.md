# Repository Setup Guide 📦

Complete guide for preparing and committing the GuardianEye CCTV system to a Git repository.

---

## 🎯 Quick Start

### Automatic Setup (Recommended)

```bash
# Run the preparation script
./prepare-repo.sh

# Navigate to the new repository
cd guardianeye-repo

# Initialize Git
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: GuardianEye CCTV System"

# Add remote and push
git remote add origin <your-repo-url>
git push -u origin main
```

---

## 📁 Repository Structure

The script creates a clean repository with this structure:

```
guardianeye-repo/
├── api/                          # Backend API
│   ├── routes/                   # API endpoints
│   ├── services/                 # Business logic
│   ├── models/                   # Data models
│   ├── middleware/               # Auth & middleware
│   ├── known_faces/              # Face database
│   │   ├── .gitkeep
│   │   └── metadata.json
│   ├── registered_photos/        # User photos
│   │   └── .gitkeep
│   ├── main.py                   # API entry point
│   ├── requirements.txt          # Python dependencies
│   └── yolov3-tiny.cfg          # YOLO config
│
├── web/                          # Web frontend
│   ├── monitor.html              # Monitor page
│   ├── index.html                # Camera page
│   ├── recordings-manager.html   # Recordings manager
│   └── *.html                    # Other pages
│
├── components/                   # React Native components
│   └── *.tsx
│
├── screens/                      # React Native screens
│   └── *.tsx
│
├── services/                     # React Native services
│   └── *.ts
│
├── assets/                       # Mobile app assets
│   ├── icon.png
│   ├── splash-icon.png
│   └── ...
│
├── recordings/                   # Video recordings
│   ├── .gitkeep
│   └── metadata.json
│
├── logs/                         # Application logs
│   └── .gitkeep
│
├── docs/                         # Documentation
│   └── *.md
│
├── .gitignore                    # Git ignore rules
├── .env.example                  # Environment template
├── config.json                   # Configuration
├── config.docker.json            # Docker config template
├── Dockerfile                    # Docker image
├── Dockerfile.production         # Production Docker image
├── docker-compose.yml            # Docker Compose config
├── docker-compose.production.yml # Production Compose config
├── docker-entrypoint.sh          # Container entrypoint
├── docker-deploy.sh              # Deployment script
├── configure-urls.sh             # URL configuration helper
├── start_dual_server.py          # Server startup script
├── App.tsx                       # Mobile app entry
├── app.json                      # Expo config
├── package.json                  # Node dependencies
├── tsconfig.json                 # TypeScript config
└── README.md                     # Main documentation
```

---

## 🚫 What's Excluded (.gitignore)

### Large Files
- ❌ `api/yolov3-tiny.weights` (237 MB) - Download separately
- ❌ `api/face_landmarker.task` (Large model file)
- ❌ `recordings/*.webm` (Video files)
- ❌ `recordings/*.mp4` (Video files)

### Sensitive Data
- ❌ `api/known_faces/*.npy` (Face embeddings)
- ❌ `api/registered_photos/*.jpg` (User photos)
- ❌ `.env` (Environment variables)
- ❌ `*.pem`, `*.key` (SSL certificates)

### Generated Files
- ❌ `__pycache__/` (Python cache)
- ❌ `node_modules/` (Node dependencies)
- ❌ `.expo/` (Expo cache)
- ❌ `*.log` (Log files)

### IDE Files
- ❌ `.vscode/` (VSCode settings)
- ❌ `.idea/` (JetBrains IDEs)
- ❌ `.DS_Store` (macOS)

---

## ✅ What's Included

### Source Code
- ✅ All Python API code
- ✅ All HTML/JavaScript web files
- ✅ All React Native mobile app code
- ✅ All TypeScript components

### Configuration
- ✅ `config.json` (with localhost defaults)
- ✅ `config.docker.json` (Docker template)
- ✅ `.env.example` (Environment template)
- ✅ `.gitignore` (Comprehensive ignore rules)

### Docker Files
- ✅ `Dockerfile` (Development)
- ✅ `Dockerfile.production` (Production)
- ✅ `docker-compose.yml` (Development)
- ✅ `docker-compose.production.yml` (Production)
- ✅ `docker-entrypoint.sh` (Initialization)

### Scripts
- ✅ `start_dual_server.py` (Server startup)
- ✅ `docker-deploy.sh` (Deployment automation)
- ✅ `configure-urls.sh` (URL configuration)
- ✅ `api/download_yolo.py` (YOLO weights downloader)

### Documentation
- ✅ `README.md` (Main documentation)
- ✅ All `*.md` files in `docs/`
- ✅ Setup guides
- ✅ Troubleshooting guides

### Placeholders
- ✅ `.gitkeep` files for empty directories
- ✅ `metadata.json` files (empty templates)

---

## 📝 Post-Setup Instructions

### 1. Download Large Files

After cloning the repository, download required large files:

```bash
# Download YOLO weights
cd api
python download_yolo.py

# Or manually download
wget https://pjreddie.com/media/files/yolov3-tiny.weights
```

### 2. Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Edit with your settings
nano .env

# Update config.json with your IP
./configure-urls.sh
```

### 3. Install Dependencies

**Python (API):**
```bash
cd api
pip install -r requirements.txt
```

**Node.js (Mobile App):**
```bash
npm install
# or
yarn install
```

### 4. Deploy

**Using Docker:**
```bash
docker-compose up -d
```

**Manual:**
```bash
python start_dual_server.py
```

---

## 🔐 Security Considerations

### Before Committing

1. **Check for sensitive data:**
   ```bash
   # Search for potential secrets
   grep -r "password" .
   grep -r "secret" .
   grep -r "token" .
   ```

2. **Verify .env is excluded:**
   ```bash
   git status
   # Should NOT show .env file
   ```

3. **Check .gitignore is working:**
   ```bash
   git status
   # Should NOT show:
   # - __pycache__/
   # - node_modules/
   # - *.weights
   # - *.pem
   ```

### After Committing

1. **Change default tokens:**
   - Update `authToken` in `config.json`
   - Generate new SSL certificates
   - Use strong passwords

2. **Use environment variables:**
   - Never commit `.env` file
   - Use `.env.example` as template
   - Document required variables

3. **Protect sensitive branches:**
   - Enable branch protection
   - Require pull request reviews
   - Enable status checks

---

## 📦 Repository Checklist

### Before First Commit

- [ ] Run `prepare-repo.sh` script
- [ ] Review generated `guardianeye-repo/` directory
- [ ] Check `.gitignore` is present
- [ ] Verify no sensitive data included
- [ ] Update `README.md` with your info
- [ ] Update `config.json` with localhost defaults
- [ ] Test that large files are excluded

### First Commit

- [ ] `git init`
- [ ] `git add .`
- [ ] `git status` (verify files)
- [ ] `git commit -m "Initial commit"`
- [ ] Create remote repository
- [ ] `git remote add origin <url>`
- [ ] `git push -u origin main`

### After First Commit

- [ ] Add repository description
- [ ] Add topics/tags
- [ ] Enable GitHub Actions (optional)
- [ ] Set up branch protection
- [ ] Add collaborators
- [ ] Create initial release

---

## 🔄 Updating Repository

### Adding New Files

```bash
# Add specific files
git add path/to/file

# Add all changes
git add .

# Commit
git commit -m "Description of changes"

# Push
git push
```

### Updating .gitignore

```bash
# Edit .gitignore
nano .gitignore

# Remove cached files that should be ignored
git rm -r --cached .
git add .
git commit -m "Update .gitignore"
git push
```

### Creating Releases

```bash
# Tag a version
git tag -a v1.0.0 -m "Release version 1.0.0"

# Push tags
git push --tags

# Create release on GitHub
# Go to Releases → Create new release
```

---

## 🌿 Branching Strategy

### Recommended Branches

```
main (or master)     - Production-ready code
├── develop          - Development branch
├── feature/*        - New features
├── bugfix/*         - Bug fixes
└── hotfix/*         - Urgent fixes
```

### Workflow

```bash
# Create feature branch
git checkout -b feature/new-feature

# Make changes and commit
git add .
git commit -m "Add new feature"

# Push to remote
git push -u origin feature/new-feature

# Create pull request on GitHub
# Merge after review
```

---

## 📊 Repository Size

### Expected Sizes

**With .gitignore (recommended):**
- Repository: ~50-100 MB
- Clone time: 1-2 minutes

**Without .gitignore (not recommended):**
- Repository: ~500+ MB
- Clone time: 10+ minutes

### Large Files Excluded

| File | Size | Why Excluded |
|------|------|--------------|
| `yolov3-tiny.weights` | 237 MB | Download separately |
| `face_landmarker.task` | ~10 MB | Download separately |
| Recordings | Variable | User-generated content |
| Registered photos | Variable | Privacy/sensitive data |

---

## 🆘 Troubleshooting

### Script Fails

```bash
# Make script executable
chmod +x prepare-repo.sh

# Run with bash explicitly
bash prepare-repo.sh
```

### Files Not Excluded

```bash
# Check .gitignore syntax
cat .gitignore

# Remove cached files
git rm -r --cached .
git add .
git commit -m "Fix .gitignore"
```

### Large Repository Size

```bash
# Check repository size
du -sh .git

# Find large files
git rev-list --objects --all | \
  git cat-file --batch-check='%(objecttype) %(objectname) %(objectsize) %(rest)' | \
  awk '/^blob/ {print substr($0,6)}' | \
  sort --numeric-sort --key=2 | \
  tail -n 10

# Remove large files from history (if needed)
git filter-branch --tree-filter 'rm -f path/to/large/file' HEAD
```

---

## 🎉 Success Checklist

After completing the setup, verify:

- ✅ Repository created successfully
- ✅ `.gitignore` working correctly
- ✅ No sensitive data committed
- ✅ Large files excluded
- ✅ Documentation included
- ✅ Scripts executable
- ✅ Configuration files present
- ✅ README.md updated
- ✅ First commit successful
- ✅ Remote repository connected

---

## 📚 Additional Resources

- [Git Documentation](https://git-scm.com/doc)
- [GitHub Guides](https://guides.github.com/)
- [GitLab Documentation](https://docs.gitlab.com/)
- [Bitbucket Tutorials](https://www.atlassian.com/git/tutorials)

---

**Your GuardianEye repository is now ready for version control!** 🎉

---

*Repository setup guide for GuardianEye CCTV System*  
*Clean, secure, and ready to commit*