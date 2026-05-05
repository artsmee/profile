/**
 * Gallery Manager - Admin JavaScript
 * Manages gallery items with localStorage persistence
 */

class GalleryManager {
    constructor() {
        this.gallery = this.loadGallery();
        this.currentImage = null;
        this.deleteId = null;
        this.currentFilter = 'all';
        this.init();
    }

    init() {
        this.bindEvents();
        this.renderGallery();
        this.updateStats();
    }

    // ========================================
    // Event Binding
    // ========================================
    bindEvents() {
        // Form submission
        document.getElementById('galleryForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveArtwork();
        });

        // Image upload via drag & drop
        const dropZone = document.getElementById('dropZone');
        const imageInput = document.getElementById('imageInput');

        dropZone.addEventListener('click', () => imageInput.click());
        
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('dragover');
        });

        dropZone.addEventListener('dragleave', () => {
            dropZone.classList.remove('dragover');
        });

        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            const file = e.dataTransfer.files[0];
            if (file && file.type.startsWith('image/')) {
                this.handleImageUpload(file);
            }
        });

        imageInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                this.handleImageUpload(file);
            }
        });

        // Remove image button
        document.getElementById('removeImageBtn').addEventListener('click', () => {
            this.removeImage();
        });

        // Confirm delete
        document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
            this.confirmDelete();
        });
    }

    // ========================================
    // Image Handling
    // ========================================
    handleImageUpload(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            this.currentImage = e.target.result;
            this.showImagePreview(e.target.result);
        };
        reader.readAsDataURL(file);
    }

    showImagePreview(imageData) {
        const preview = document.getElementById('imagePreview');
        const removeBtn = document.getElementById('removeImageBtn');
        const dropZone = document.getElementById('dropZone');
        
        preview.src = imageData;
        preview.style.display = 'block';
        removeBtn.style.display = 'inline-block';
        dropZone.style.display = 'none';
    }

    removeImage() {
        this.currentImage = null;
        document.getElementById('imagePreview').style.display = 'none';
        document.getElementById('removeImageBtn').style.display = 'none';
        document.getElementById('dropZone').style.display = 'block';
        document.getElementById('imageInput').value = '';
    }

    // ========================================
    // CRUD Operations
    // ========================================
    saveArtwork() {
        const editId = document.getElementById('editId').value;
        const title = document.getElementById('artworkTitle').value.trim();
        const category = document.getElementById('artworkCategory').value;
        const medium = document.getElementById('artworkMedium').value.trim();
        const description = document.getElementById('artworkDescription').value.trim();

        if (!title || !category) {
            this.showToast('Please fill in required fields', 'error');
            return;
        }

        const artwork = {
            id: editId || Date.now().toString(),
            title,
            category,
            medium: medium || 'N/A',
            description: description || '',
            image: this.currentImage,
            createdAt: editId ? this.gallery.find(i => i.id === editId)?.createdAt || new Date().toISOString() : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        if (editId) {
            const index = this.gallery.findIndex(item => item.id === editId);
            if (index !== -1) {
                // Keep existing image if no new one uploaded
                if (!this.currentImage && this.gallery[index].image) {
                    artwork.image = this.gallery[index].image;
                }
                this.gallery[index] = artwork;
                this.showToast('Artwork updated successfully!');
            }
        } else {
            this.gallery.push(artwork);
            this.showToast('Artwork added successfully!');
        }

        this.saveGallery();
        this.resetForm();
        this.renderGallery();
        this.updateStats();
    }

    editArtwork(id) {
        const artwork = this.gallery.find(item => item.id === id);
        if (!artwork) return;

        document.getElementById('editId').value = artwork.id;
        document.getElementById('artworkTitle').value = artwork.title;
        document.getElementById('artworkCategory').value = artwork.category;
        document.getElementById('artworkMedium').value = artwork.medium;
        document.getElementById('artworkDescription').value = artwork.description;

        if (artwork.image) {
            this.currentImage = artwork.image;
            this.showImagePreview(artwork.image);
        }

        document.getElementById('submitBtn').innerHTML = '<i class="fas fa-save me-2"></i>Update Artwork';
        document.getElementById('cancelBtn').style.display = 'block';

        // Scroll to form
        document.querySelector('.admin-card').scrollIntoView({ behavior: 'smooth' });
    }

    deleteArtwork(id) {
        const artwork = this.gallery.find(item => item.id === id);
        if (artwork) {
            this.deleteId = id;
            document.getElementById('deleteItemTitle').textContent = `"${artwork.title}"`;
            const modal = new bootstrap.Modal(document.getElementById('deleteModal'));
            modal.show();
        }
    }

    confirmDelete() {
        if (this.deleteId) {
            this.gallery = this.gallery.filter(item => item.id !== this.deleteId);
            this.saveGallery();
            this.renderGallery();
            this.updateStats();
            this.showToast('Artwork deleted successfully!');
            
            const modal = bootstrap.Modal.getInstance(document.getElementById('deleteModal'));
            modal.hide();
            this.deleteId = null;
        }
    }

    // ========================================
    // Gallery Rendering
    // ========================================
    renderGallery() {
        const grid = document.getElementById('galleryGrid');
        let filtered = this.gallery;

        if (this.currentFilter !== 'all') {
            filtered = this.gallery.filter(item => item.category === this.currentFilter);
        }

        if (filtered.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-image"></i>
                    <h5>No Artworks ${this.currentFilter !== 'all' ? 'in this Category' : 'Yet'}</h5>
                    <p>${this.currentFilter !== 'all' ? 'Switch to "All" tab or add new artwork' : 'Add your first artwork using the form'}</p>
                </div>
            `;
            return;
        }

        // Sort by newest first
        const sorted = [...filtered].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        grid.innerHTML = sorted.map(item => `
            <div class="gallery-item" data-id="${item.id}">
                <div class="row">
                    <div class="col-md-3">
                        ${item.image ? 
                            `<img src="${item.image}" alt="${item.title}">` :
                            `<div style="width: 100%; height: 150px; background: linear-gradient(135deg, #FCE4EC 0%, #F48FB1 100%); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: #AD1457; font-size: 3rem;">
                                <i class="fas fa-image"></i>
                            </div>`
                        }
                    </div>
                    <div class="col-md-9">
                        <div class="title">${item.title}</div>
                        <div class="category">
                            <span class="badge" style="background: ${this.getCategoryColor(item.category)};">${this.formatCategory(item.category)}</span>
                            ${item.medium ? `<span class="ms-2 text-muted">| ${item.medium}</span>` : ''}
                        </div>
                        ${item.description ? `<p class="small text-muted mb-2">${item.description}</p>` : ''}
                        <div class="actions">
                            <button class="btn btn-warning" onclick="galleryManager.editArtwork('${item.id}')">
                                <i class="fas fa-edit me-1"></i>Edit
                            </button>
                            <button class="btn btn-danger" onclick="galleryManager.deleteArtwork('${item.id}')">
                                <i class="fas fa-trash me-1"></i>Delete
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    }

    filterGallery(category) {
        this.currentFilter = category;
        
        // Update active tab
        document.querySelectorAll('.filter-tabs button').forEach(btn => {
            btn.classList.remove('active');
        });
        event.target.classList.add('active');

        this.renderGallery();
    }

    // ========================================
    // Statistics
    // ========================================
    updateStats() {
        document.getElementById('totalCount').textContent = this.gallery.length;
        document.getElementById('paintingsCount').textContent = this.gallery.filter(i => i.category === 'paintings').length;
        document.getElementById('sketchesCount').textContent = this.gallery.filter(i => i.category === 'sketches').length;
        document.getElementById('digitalCount').textContent = this.gallery.filter(i => i.category === 'digital').length;
    }

    // ========================================
    // Storage
    // ========================================
    saveGallery() {
        localStorage.setItem('imeeGallery', JSON.stringify(this.gallery));
    }

    loadGallery() {
        const stored = localStorage.getItem('imeeGallery');
        return stored ? JSON.parse(stored) : [];
    }

    clearAll() {
        if (confirm('Are you sure you want to delete all artworks? This cannot be undone.')) {
            this.gallery = [];
            this.saveGallery();
            this.renderGallery();
            this.updateStats();
            this.showToast('All artworks cleared!');
        }
    }

    // ========================================
    // Form Management
    // ========================================
    resetForm() {
        document.getElementById('galleryForm').reset();
        document.getElementById('editId').value = '';
        document.getElementById('submitBtn').innerHTML = '<i class="fas fa-save me-2"></i>Add Artwork';
        document.getElementById('cancelBtn').style.display = 'none';
        this.removeImage();
    }

    // ========================================
    // Export to HTML
    // ========================================
    exportGallery() {
        if (this.gallery.length === 0) {
            this.showToast('No artworks to export. Add some first!', 'error');
            return;
        }

        try {
            // Generate gallery HTML
            const galleryHTML = this.generateGalleryHTML();
            
            // Generate complete HTML file
            const completeHTML = this.generateCompleteHTML(galleryHTML);
            
            // Create download
            const blob = new Blob([completeHTML], { type: 'text/html' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'index-updated.html';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.showToast('Gallery exported successfully! Download started.');
        } catch (err) {
            console.error('Export error:', err);
            this.showToast('Export failed: ' + err.message, 'error');
        }
    }

    generateCompleteHTML(galleryContent) {
        const profileImage = this.gallery[0]?.image || '';
        
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Imee Isanan - Artist Portfolio</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=Lato:wght@300;400;700&display=swap" rel="stylesheet">
    <style>
        :root { --primary-pink: #E91E63; --light-pink: #FCE4EC; --medium-pink: #F48FB1; --dark-pink: #AD1457; --soft-pink: #FFF0F5; --tulip-pink: #FF69B4; --rose-pink: #FF1493; --pale-pink: #F8BBD9; --cream: #FFF5F7; --text-dark: #4A4A4A; --text-light: #777; --white: #FFFFFF; --shadow: rgba(233, 30, 99, 0.15); }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Lato', sans-serif; color: var(--text-dark); background-color: var(--cream); overflow-x: hidden; }
        h1, h2, h3, h4, h5, h6 { font-family: 'Playfair Display', serif; color: var(--dark-pink); }
        a { color: var(--primary-pink); text-decoration: none; transition: all 0.3s ease; }
        a:hover { color: var(--dark-pink); }
        .navbar { background: linear-gradient(135deg, var(--white) 0%, var(--soft-pink) 100%); box-shadow: 0 2px 20px var(--shadow); padding: 1rem 0; transition: all 0.3s ease; }
        .navbar-brand { font-family: 'Playfair Display', serif; font-size: 1.5rem; font-weight: 600; color: var(--dark-pink) !important; }
        .tulip-icon { font-size: 1.3rem; margin-right: 0.5rem; }
        .nav-link { color: var(--text-dark) !important; font-weight: 500; margin: 0 0.5rem; position: relative; transition: all 0.3s ease; }
        .nav-link::after { content: ''; position: absolute; bottom: 0; left: 0; width: 0; height: 2px; background: var(--primary-pink); transition: width 0.3s ease; }
        .nav-link:hover::after, .nav-link.active::after { width: 100%; }
        .nav-link:hover { color: var(--primary-pink) !important; }
        .hero-section { min-height: 100vh; background: linear-gradient(135deg, var(--soft-pink) 0%, var(--light-pink) 50%, var(--cream) 100%); position: relative; display: flex; align-items: center; padding-top: 80px; overflow: hidden; }
        .hero-section::before { content: '🌷'; position: absolute; font-size: 3rem; opacity: 0.1; top: 15%; left: 5%; animation: float 6s ease-in-out infinite; }
        .hero-section::after { content: '🌷'; position: absolute; font-size: 4rem; opacity: 0.08; bottom: 20%; right: 10%; animation: float 8s ease-in-out infinite reverse; }
        @keyframes float { 0%, 100% { transform: translateY(0px) rotate(0deg); } 50% { transform: translateY(-20px) rotate(5deg); } }
        .hero-content h1 { font-size: 3.5rem; font-weight: 700; color: var(--dark-pink); margin-bottom: 0.5rem; text-shadow: 2px 2px 4px var(--shadow); }
        .hero-content .lead { font-size: 1.5rem; color: var(--primary-pink); font-weight: 400; margin-bottom: 0.5rem; }
        .hero-subtitle { font-size: 1.1rem; color: var(--text-light); font-style: italic; margin-bottom: 2rem; }
        .hero-image { display: flex; justify-content: center; align-items: center; }
        .profile-image-container { position: relative; padding: 10px; background: var(--white); border-radius: 50%; box-shadow: 0 20px 60px var(--shadow); }
        .profile-image-container::before { content: '🌷'; position: absolute; top: -10px; right: -10px; font-size: 2.5rem; z-index: 10; animation: float 4s ease-in-out infinite; }
        .profile-image { width: 300px; height: 300px; object-fit: cover; border-radius: 50%; display: block; }
        .btn-primary { background: linear-gradient(135deg, var(--primary-pink) 0%, var(--dark-pink) 100%); border: none; padding: 0.8rem 2rem; font-weight: 500; border-radius: 50px; box-shadow: 0 4px 15px rgba(233, 30, 99, 0.3); transition: all 0.3s ease; }
        .btn-primary:hover { transform: translateY(-3px); box-shadow: 0 8px 25px rgba(233, 30, 99, 0.4); background: linear-gradient(135deg, var(--dark-pink) 0%, var(--primary-pink) 100%); }
        .section-title { font-size: 2.5rem; font-weight: 600; margin-bottom: 0.5rem; color: var(--dark-pink); }
        .tulip-divider { font-size: 1.2rem; color: var(--medium-pink); margin-bottom: 2rem; letter-spacing: 0.5rem; }
        .about-section { background: var(--white); position: relative; }
        .about-section::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 5px; background: linear-gradient(90deg, var(--light-pink), var(--primary-pink), var(--light-pink)); }
        .about-image { position: relative; }
        .image-frame { position: relative; padding: 20px; background: var(--white); border-radius: 20px; box-shadow: 0 15px 50px var(--shadow); }
        .image-frame::before { content: '🌷'; position: absolute; top: -15px; left: -15px; font-size: 2rem; z-index: 10; }
        .about-profile-image { width: 100%; height: 350px; object-fit: cover; border-radius: 15px; display: block; }
        .about-text { font-size: 1.1rem; line-height: 1.8; color: var(--text-dark); margin-bottom: 1rem; }
        .artist-info { background: var(--soft-pink); padding: 1.5rem; border-radius: 15px; border-left: 4px solid var(--primary-pink); }
        .info-item { margin-bottom: 0.8rem; }
        .info-label { font-weight: 600; color: var(--dark-pink); margin-right: 0.5rem; }
        .info-label i { margin-right: 0.5rem; color: var(--primary-pink); }
        .gallery-section { background: linear-gradient(180deg, var(--soft-pink) 0%, var(--cream) 100%); position: relative; padding: 3rem 0; }
        .nav-pills .nav-link { color: var(--dark-pink) !important; background: var(--white); border: 2px solid var(--medium-pink); border-radius: 50px; padding: 0.6rem 1.5rem; margin: 0 0.3rem 0.5rem; font-weight: 500; transition: all 0.3s ease; }
        .nav-pills .nav-link:hover { background: var(--light-pink); transform: translateY(-2px); }
        .nav-pills .nav-link.active { background: linear-gradient(135deg, var(--primary-pink) 0%, var(--dark-pink) 100%); color: var(--white) !important; border-color: var(--primary-pink); box-shadow: 0 4px 15px var(--shadow); }
        .carousel-container { background: var(--white); border-radius: 25px; padding: 2rem; box-shadow: 0 20px 60px var(--shadow); }
        .artwork-display { display: flex; justify-content: center; align-items: center; min-height: 400px; }
        .artwork-display img { max-width: 100%; max-height: 400px; object-fit: contain; border-radius: 15px; box-shadow: 0 10px 30px var(--shadow); }
        .artwork-placeholder { width: 100%; max-width: 600px; height: 400px; border-radius: 20px; display: flex; flex-direction: column; justify-content: center; align-items: center; position: relative; overflow: hidden; transition: all 0.3s ease; }
        .artwork-placeholder:hover { transform: scale(1.02); }
        .artwork-placeholder i { font-size: 4rem; margin-bottom: 1rem; opacity: 0.8; }
        .artwork-placeholder span { font-size: 1.2rem; font-weight: 500; text-align: center; padding: 0 1rem; }
        .artwork-placeholder.paintings { background: linear-gradient(135deg, #FFE4E1 0%, #FFC0CB 50%, #FFB6C1 100%); color: var(--dark-pink); }
        .artwork-placeholder.sketches { background: linear-gradient(135deg, #F5F5F5 0%, #E8E8E8 50%, #D3D3D3 100%); color: #555; }
        .artwork-placeholder.digital { background: linear-gradient(135deg, #E6F3FF 0%, #B8D4E3 50%, #87CEEB 100%); color: #1E90FF; }
        .artwork-placeholder.mixed { background: linear-gradient(135deg, #FFF8DC 0%, #F0E68C 50%, #DAA520 100%); color: #B8860B; }
        .carousel-control-prev, .carousel-control-next { width: 50px; height: 50px; background: var(--primary-pink); border-radius: 50%; top: 50%; transform: translateY(-50%); opacity: 0.9; transition: all 0.3s ease; }
        .carousel-control-prev { left: -25px; }
        .carousel-control-next { right: -25px; }
        .carousel-control-prev:hover, .carousel-control-next:hover { background: var(--dark-pink); opacity: 1; transform: translateY(-50%) scale(1.1); }
        .thumbnail-nav { display: flex; justify-content: center; gap: 1rem; margin-top: 2rem; flex-wrap: wrap; }
        .thumb-item { display: flex; flex-direction: column; align-items: center; cursor: pointer; transition: all 0.3s ease; padding: 0.5rem; border-radius: 15px; }
        .thumb-item:hover { background: var(--light-pink); transform: translateY(-5px); }
        .thumb-item.active { background: var(--soft-pink); box-shadow: 0 5px 20px var(--shadow); }
        .thumb-item img { width: 80px; height: 80px; object-fit: cover; border-radius: 15px; border: 3px solid transparent; transition: all 0.3s ease; }
        .thumb-item.active img, .thumb-item:hover img { border-color: var(--primary-pink); box-shadow: 0 0 0 3px var(--primary-pink); }
        .thumb-placeholder { width: 80px; height: 80px; border-radius: 15px; display: flex; justify-content: center; align-items: center; margin-bottom: 0.5rem; border: 3px solid transparent; transition: all 0.3s ease; }
        .thumb-placeholder i { font-size: 1.5rem; }
        .thumb-placeholder.paintings { background: linear-gradient(135deg, #FFE4E1 0%, #FFC0CB 100%); color: var(--dark-pink); }
        .thumb-placeholder.sketches { background: linear-gradient(135deg, #F5F5F5 0%, #D3D3D3 100%); color: #555; }
        .thumb-placeholder.digital { background: linear-gradient(135deg, #E6F3FF 0%, #87CEEB 100%); color: #1E90FF; }
        .thumb-placeholder.mixed { background: linear-gradient(135deg, #FFF8DC 0%, #DAA520 100%); color: #B8860B; }
        .thumb-item span { font-size: 0.85rem; color: var(--text-dark); text-align: center; max-width: 90px; font-weight: 500; }
        .mediums-section { background: var(--white); position: relative; padding: 3rem 0; }
        .mediums-section::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 5px; background: linear-gradient(90deg, var(--light-pink), var(--primary-pink), var(--light-pink)); }
        .medium-card { background: var(--white); border-radius: 25px; padding: 2rem; text-align: center; box-shadow: 0 10px 40px var(--shadow); border: 2px solid var(--light-pink); transition: all 0.3s ease; height: 100%; }
        .medium-card:hover { transform: translateY(-10px); box-shadow: 0 20px 60px var(--shadow); border-color: var(--primary-pink); }
        .medium-icon { width: 80px; height: 80px; background: linear-gradient(135deg, var(--light-pink) 0%, var(--medium-pink) 100%); border-radius: 50%; display: flex; justify-content: center; align-items: center; margin: 0 auto 1.5rem; }
        .medium-icon i { font-size: 2rem; color: var(--dark-pink); }
        .medium-card h4 { margin-bottom: 1rem; color: var(--dark-pink); }
        .medium-list { list-style: none; padding: 0; text-align: left; margin-top: 1rem; }
        .medium-list li { padding: 0.4rem 0; padding-left: 1.5rem; position: relative; color: var(--text-dark); font-size: 0.9rem; }
        .medium-list li::before { content: '🌷'; position: absolute; left: 0; font-size: 0.8rem; }
        .contact-section { background: linear-gradient(135deg, var(--soft-pink) 0%, var(--light-pink) 100%); position: relative; padding: 3rem 0; }
        .contact-item { background: var(--white); padding: 1.5rem; border-radius: 20px; box-shadow: 0 10px 30px var(--shadow); transition: all 0.3s ease; height: 100%; }
        .contact-item:hover { transform: translateY(-5px); box-shadow: 0 15px 40px var(--shadow); }
        .contact-item i { font-size: 2rem; color: var(--primary-pink); margin-bottom: 1rem; }
        .footer { background: linear-gradient(135deg, var(--dark-pink) 0%, var(--primary-pink) 100%); color: var(--white); padding: 2rem 0; }
        .social-links a { color: var(--white); font-size: 1.3rem; transition: all 0.3s ease; }
        .social-links a:hover { color: var(--light-pink); transform: translateY(-3px); }
        @media (max-width: 991px) { .profile-image { width: 250px; height: 250px; } .hero-content h1 { font-size: 2.5rem; } }
        @media (max-width: 767px) { .profile-image { width: 200px; height: 200px; } .hero-content h1 { font-size: 2rem; } .artwork-display { min-height: 300px; } }
    </style>
</head>
<body>
    <nav class="navbar navbar-expand-lg fixed-top">
        <div class="container">
            <a class="navbar-brand" href="#"><span class="tulip-icon">🌷</span> Imee Isanan</a>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav"><span class="navbar-toggler-icon"></span></button>
            <div class="collapse navbar-collapse" id="navbarNav">
                <ul class="navbar-nav ms-auto">
                    <li class="nav-item"><a class="nav-link" href="#home">Home</a></li>
                    <li class="nav-item"><a class="nav-link" href="#about">About</a></li>
                    <li class="nav-item"><a class="nav-link" href="#gallery">Gallery</a></li>
                    <li class="nav-item"><a class="nav-link" href="#contact">Contact</a></li>
                </ul>
            </div>
        </div>
    </nav>

    <section id="home" class="hero-section">
        <div class="container h-100">
            <div class="row h-100 align-items-center">
                <div class="col-lg-6 hero-content">
                    <h1 class="display-3 fw-bold">Imee Isanan</h1>
                    <p class="lead">Visual Artist from Samar</p>
                    <p class="hero-subtitle">Creating beauty through colors and imagination</p>
                    <a href="#gallery" class="btn btn-primary btn-lg mt-3">View My Works</a>
                </div>
                <div class="col-lg-6 hero-image">
                    <div class="profile-image-container">
                        ${profileImage ? `<img src="${profileImage}" alt="Imee Isanan" class="profile-image">` : '<div style="width: 300px; height: 300px; background: linear-gradient(135deg, #F48FB1 0%, #E91E63 100%); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-size: 6rem;"><i class="fas fa-user-circle"></i></div>'}
                    </div>
                </div>
            </div>
        </div>
    </section>

    <section id="about" class="about-section py-5">
        <div class="container">
            <div class="row align-items-center">
                <div class="col-lg-5 mb-4 mb-lg-0">
                    <div class="about-image">
                        <div class="image-frame">
                            ${profileImage ? `<img src="${profileImage}" alt="Imee Isanan" class="about-profile-image">` : '<div style="width: 100%; height: 350px; background: linear-gradient(135deg, #F8BBD9 0%, #FCE4EC 100%); border-radius: 15px; display: flex; align-items: center; justify-content: center; color: #E91E63; font-size: 5rem;"><i class="fas fa-palette"></i></div>'}
                        </div>
                    </div>
                </div>
                <div class="col-lg-7">
                    <h2 class="section-title">About Me</h2>
                    <div class="tulip-divider">🌷 🌷 🌷</div>
                    <p class="about-text">Hello! I'm <strong>Imee Isanan</strong>, born on August 20, 2004. I am a passionate visual artist from <strong>Brgy. Tinaugan, Zumarraga, Samar</strong>.</p>
                    <p class="about-text">Art has always been my way of expressing emotions and capturing the beauty of life. Inspired by the natural beauty of my hometown and the delicate charm of tulips, my work explores various mediums and styles.</p>
                    <div class="artist-info mt-4">
                        <div class="info-item"><span class="info-label"><i class="fas fa-birthday-cake"></i> Birth Date:</span><span class="info-value">August 20, 2004</span></div>
                        <div class="info-item"><span class="info-label"><i class="fas fa-map-marker-alt"></i> Location:</span><span class="info-value">Brgy. Tinaugan, Zumarraga, Samar</span></div>
                        <div class="info-item"><span class="info-label"><i class="fas fa-paint-brush"></i> Specialization:</span><span class="info-value">Visual Arts, Mixed Media</span></div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <section id="gallery" class="gallery-section">
        <div class="container">
            <h2 class="section-title text-center">Art Gallery</h2>
            <div class="tulip-divider text-center">🌷 🌷 🌷</div>
            <ul class="nav nav-pills justify-content-center mb-5" id="galleryTabs" role="tablist">
                <li class="nav-item"><button class="nav-link active" data-bs-toggle="pill" data-bs-target="#all">All Works</button></li>
                <li class="nav-item"><button class="nav-link" data-bs-toggle="pill" data-bs-target="#paintings">Paintings</button></li>
                <li class="nav-item"><button class="nav-link" data-bs-toggle="pill" data-bs-target="#sketches">Sketches</button></li>
                <li class="nav-item"><button class="nav-link" data-bs-toggle="pill" data-bs-target="#digital">Digital Art</button></li>
                <li class="nav-item"><button class="nav-link" data-bs-toggle="pill" data-bs-target="#mixed">Mixed Media</button></li>
            </ul>
            <div class="tab-content" id="galleryTabContent">
                ${galleryContent}
            </div>
        </div>
    </section>

    <section class="mediums-section">
        <div class="container">
            <h2 class="section-title text-center">Art Mediums</h2>
            <div class="tulip-divider text-center">🌷 🌷 🌷</div>
            <div class="row mt-5">
                <div class="col-md-6 col-lg-3 mb-4"><div class="medium-card"><div class="medium-icon"><i class="fas fa-image"></i></div><h4>Paintings</h4><p>Oil, acrylic, and watercolor paintings.</p></div></div>
                <div class="col-md-6 col-lg-3 mb-4"><div class="medium-card"><div class="medium-icon"><i class="fas fa-pencil-alt"></i></div><h4>Sketches</h4><p>Traditional drawings and illustrations.</p></div></div>
                <div class="col-md-6 col-lg-3 mb-4"><div class="medium-card"><div class="medium-icon"><i class="fas fa-laptop"></i></div><h4>Digital Art</h4><p>Digital illustrations and paintings.</p></div></div>
                <div class="col-md-6 col-lg-3 mb-4"><div class="medium-card"><div class="medium-icon"><i class="fas fa-layer-group"></i></div><h4>Mixed Media</h4><p>Experimental mixed material works.</p></div></div>
            </div>
        </div>
    </section>

    <section id="contact" class="contact-section">
        <div class="container">
            <h2 class="section-title text-center">Get In Touch</h2>
            <div class="tulip-divider text-center">🌷 🌷 🌷</div>
            <div class="row mt-4">
                <div class="col-md-6 col-lg-3 mb-3"><div class="contact-item"><i class="fas fa-map-marker-alt"></i><p>Brgy. Tinaugan<br>Zumarraga, Samar</p></div></div>
                <div class="col-md-6 col-lg-3 mb-3"><div class="contact-item"><i class="fas fa-envelope"></i><p>imee.isanan143@gmail.com</p></div></div>
                <div class="col-md-6 col-lg-3 mb-3"><div class="contact-item"><i class="fas fa-phone"></i><p>09305822312</p></div></div>
                <div class="col-md-6 col-lg-3 mb-3"><div class="contact-item"><i class="fab fa-facebook"></i><p><a href="https://www.facebook.com/artsmee20">/artsmee20</a></p></div></div>
            </div>
        </div>
    </section>

    <footer class="footer">
        <div class="container">
            <div class="row align-items-center">
                <div class="col-md-6"><p>&copy; 2024 Imee Isanan. All rights reserved.</p></div>
                <div class="col-md-6 text-md-end"><div class="social-links"><a href="https://www.facebook.com/artsmee20"><i class="fab fa-facebook"></i></a></div></div>
            </div>
        </div>
    </footer>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>
    <script>
        document.querySelectorAll('a[href^="#"]').forEach(anchor => { anchor.addEventListener('click', function(e) { e.preventDefault(); const target = document.querySelector(this.getAttribute('href')); if (target) { window.scrollTo({ top: target.offsetTop - 80, behavior: 'smooth' }); } }); });
        const carousels = ['carouselAll', 'carouselPaintings', 'carouselSketches', 'carouselDigital', 'carouselMixed'];
        carousels.forEach(id => { const carousel = document.getElementById(id); if (carousel) { carousel.addEventListener('slide.bs.carousel', function(e) { const thumbs = document.querySelectorAll('#thumbnails' + id.replace('carousel', '') + ' .thumb-item'); thumbs.forEach((t, i) => t.classList.toggle('active', i === e.to)); }); const thumbsContainer = document.getElementById('thumbnails' + id.replace('carousel', '')); if (thumbsContainer) { thumbsContainer.querySelectorAll('.thumb-item').forEach((thumb, index) => { thumb.addEventListener('click', () => { bootstrap.Carousel.getInstance(carousel).to(index); }); }); } } });
    </script>
</body>
</html>`;
    }

    generateGalleryHTML() {
        const categories = ['paintings', 'sketches', 'digital', 'mixed'];
        let html = '';

        // All works tab
        html += this.generateTabContent('all', this.gallery);

        // Individual category tabs
        categories.forEach(category => {
            const items = this.gallery.filter(item => item.category === category);
            html += this.generateTabContent(category, items);
        });

        return html;
    }

    generateTabContent(category, items) {
        if (items.length === 0) return '';

        const carouselId = `carousel${category.charAt(0).toUpperCase() + category.slice(1)}`;
        const thumbsId = `thumbnails${category.charAt(0).toUpperCase() + category.slice(1)}`;
        const isActive = category === 'all' ? 'show active' : '';

        let slides = '';
        let thumbnails = '';

        items.forEach((item, index) => {
            const active = index === 0 ? 'active' : '';
            const iconClass = this.getCategoryIcon(item.category);
            const colorClass = item.category;

            slides += `
                <div class="carousel-item ${active}">
                    <div class="artwork-display">
                        ${item.image ? 
                            `<img src="${item.image}" alt="${item.title}" style="max-width: 100%; max-height: 400px; object-fit: contain; border-radius: 15px;">` :
                            `<div class="artwork-placeholder ${colorClass}">
                                <i class="${iconClass}"></i>
                                <span>${item.title}${item.medium ? ` - ${item.medium}` : ''}</span>
                            </div>`
                        }
                    </div>
                </div>
            `;

            thumbnails += `
                <div class="thumb-item ${active}" data-slide="${index}">
                    ${item.image ? 
                        `<img src="${item.image}" alt="${item.title}" style="width: 80px; height: 80px; object-fit: cover; border-radius: 15px; border: 3px solid transparent;">` :
                        `<div class="thumb-placeholder ${colorClass}"><i class="${iconClass}"></i></div>`
                    }
                    <span>${item.title}</span>
                </div>
            `;
        });

        return `
            <div class="tab-pane fade ${isActive}" id="${category}" role="tabpanel">
                <div class="carousel-container">
                    <div id="${carouselId}" class="carousel slide" data-bs-ride="carousel">
                        <div class="carousel-inner">
                            ${slides}
                        </div>
                        <button class="carousel-control-prev" type="button" data-bs-target="#${carouselId}" data-bs-slide="prev">
                            <span class="carousel-control-prev-icon"></span>
                        </button>
                        <button class="carousel-control-next" type="button" data-bs-target="#${carouselId}" data-bs-slide="next">
                            <span class="carousel-control-next-icon"></span>
                        </button>
                    </div>
                    <div class="thumbnail-nav" id="${thumbsId}">
                        ${thumbnails}
                    </div>
                </div>
            </div>
        `;
    }

    injectGalleryIntoHTML(originalHTML, galleryHTML) {
        // Find and replace the gallery tab content
        const tabContentRegex = /<div class="tab-content" id="galleryTabContent">[\s\S]*?<\/div>\s*<\/div>\s*<\/section>\s*<!-- Mediums Section/;
        
        if (tabContentRegex.test(originalHTML)) {
            return originalHTML.replace(
                tabContentRegex,
                `<div class="tab-content" id="galleryTabContent">\n                ${galleryHTML}\n            </div>\n        </div>\n    </section>\n\n    <!-- Mediums Section`
            );
        }

        // Alternative: find by comment markers
        const startMarker = '<!-- Tab Content -->';
        const endMarker = '<!-- Mediums Section -->';
        
        const startIndex = originalHTML.indexOf(startMarker);
        const endIndex = originalHTML.indexOf(endMarker);
        
        if (startIndex !== -1 && endIndex !== -1) {
            return originalHTML.substring(0, startIndex + startMarker.length) + 
                   '\n                <div class="tab-content" id="galleryTabContent">\n' + 
                   galleryHTML + 
                   '\n                </div>' +
                   originalHTML.substring(endIndex);
        }

        return originalHTML;
    }

    // ========================================
    // Utilities
    // ========================================
    formatCategory(category) {
        const map = {
            'paintings': 'Paintings',
            'sketches': 'Sketches',
            'digital': 'Digital Art',
            'mixed': 'Mixed Media'
        };
        return map[category] || category;
    }

    getCategoryColor(category) {
        const map = {
            'paintings': '#E91E63',
            'sketches': '#757575',
            'digital': '#2196F3',
            'mixed': '#FF9800'
        };
        return map[category] || '#E91E63';
    }

    getCategoryIcon(category) {
        const map = {
            'paintings': 'fas fa-image',
            'sketches': 'fas fa-pencil-alt',
            'digital': 'fas fa-laptop',
            'mixed': 'fas fa-layer-group'
        };
        return map[category] || 'fas fa-image';
    }

    showToast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        const toastId = 'toast' + Date.now();
        
        const bgColor = type === 'success' ? 'var(--primary-pink)' : '#f44336';
        
        const toastHTML = `
            <div id="${toastId}" class="toast" role="alert" style="min-width: 300px;">
                <div class="toast-header">
                    <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'} me-2"></i>
                    <strong class="me-auto">${type === 'success' ? 'Success' : 'Error'}</strong>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast"></button>
                </div>
                <div class="toast-body" style="color: var(--text-dark);">
                    ${message}
                </div>
            </div>
        `;
        
        container.insertAdjacentHTML('beforeend', toastHTML);
        const toast = new bootstrap.Toast(document.getElementById(toastId), { delay: 3000 });
        toast.show();
        
        document.getElementById(toastId).addEventListener('hidden.bs.toast', () => {
            document.getElementById(toastId).remove();
        });
    }
}

// Initialize
const galleryManager = new GalleryManager();
