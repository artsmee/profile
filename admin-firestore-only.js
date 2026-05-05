/**
 * Gallery Manager with Firestore Only (No Storage Required)
 * Stores images as base64 in Firestore documents
 * Limit: 1MB per document (use for small-medium images)
 */

class GalleryManagerFirestore {
    constructor() {
        this.gallery = [];
        this.currentImage = null;
        this.currentImageFile = null;
        this.deleteId = null;
        this.currentFilter = 'all';
        this.loading = false;
        this.init();
    }

    async init() {
        if (typeof firebase === 'undefined') {
            console.error('Firebase not loaded!');
            this.showToast('Firebase not initialized', 'error');
            return;
        }

        if (firebaseConfig.apiKey === 'YOUR_API_KEY') {
            this.showFirebaseSetupNotice();
            return;
        }

        this.bindEvents();
        await this.loadGallery();
        this.updateStats();
    }

    showFirebaseSetupNotice() {
        const container = document.querySelector('.container');
        const notice = document.createElement('div');
        notice.className = 'alert alert-warning alert-dismissible fade show mb-4';
        notice.innerHTML = `
            <h5><i class="fas fa-exclamation-triangle me-2"></i>Firebase Setup Required</h5>
            <p>Please configure Firestore:</p>
            <ol>
                <li>Go to <a href="https://console.firebase.google.com" target="_blank">Firebase Console</a></li>
                <li>Create project → Enable <strong>Firestore Database</strong> only</li>
                <li>Get config from Project Settings → Your Apps</li>
                <li>Update <code>firebase-config.js</code></li>
            </ol>
            <p class="mb-0">No Storage needed - images stored as base64 in Firestore!</p>
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        container.insertBefore(notice, container.firstChild);

        this.useLocalStorageFallback();
    }

    useLocalStorageFallback() {
        const stored = localStorage.getItem('imeeGallery');
        if (stored) {
            this.gallery = JSON.parse(stored);
            this.renderGallery();
        }
        this.bindEvents();
        this.updateStats();
    }

    bindEvents() {
        document.getElementById('galleryForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveArtwork();
        });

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

        document.getElementById('removeImageBtn').addEventListener('click', () => {
            this.removeImage();
        });

        document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
            this.confirmDelete();
        });
    }

    // ========================================
    // Firestore Operations (No Storage)
    // ========================================
    
    async loadGallery() {
        try {
            this.showLoading(true);
            
            // Test connection first
            console.log('Testing Firebase connection...');
            console.log('Firebase app:', firebase.app().name);
            console.log('Firestore instance:', firebase.firestore());
            
            const snapshot = await firebase.firestore().collection('gallery').orderBy('createdAt', 'desc').get();
            this.gallery = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            this.renderGallery();
            this.showToast(`Loaded ${this.gallery.length} artworks from cloud`);
            console.log('✅ Cloud load successful');
        } catch (error) {
            console.error('❌ Cloud load failed:', error);
            console.error('Error code:', error.code);
            console.error('Error message:', error.message);
            
            // Specific error messages
            let errorMsg = 'Cloud load failed';
            if (error.code === 'permission-denied') {
                errorMsg = 'Firestore rules blocking access. Enable test mode in Firebase Console.';
            } else if (error.code === 'not-found') {
                errorMsg = 'Database not found. Create Firestore database in Firebase Console.';
            } else if (error.code === 'unauthenticated') {
                errorMsg = 'Authentication error. Check Firebase config.';
            } else if (error.message?.includes('enable')) {
                errorMsg = 'Firestore not enabled. Go to Firebase Console > Build > Firestore Database.';
            }
            
            this.showToast(errorMsg, 'error');
            const stored = localStorage.getItem('imeeGallery');
            if (stored) {
                this.gallery = JSON.parse(stored);
                this.renderGallery();
            }
        } finally {
            this.showLoading(false);
        }
    }

    async saveArtwork() {
        // Check authentication
        const user = firebase.auth().currentUser;
        console.log('Debug - Current user:', user?.email);
        console.log('Debug - Expected:', 'imeeisanan143@gmail.com');
        if (!user) {
            this.showToast('Please sign in first', 'error');
            return;
        }
        if (user.email !== 'imeeisanan143@gmail.com') {
            this.showToast(`Not authorized. Logged in as: ${user.email}`, 'error');
            console.error('Email mismatch:', user.email, '!==', 'imeeisanan143@gmail.com');
            return;
        }

        const editId = document.getElementById('editId').value;
        const title = document.getElementById('artworkTitle').value.trim();
        const category = document.getElementById('artworkCategory').value;
        const medium = document.getElementById('artworkMedium').value.trim();
        const description = document.getElementById('artworkDescription').value.trim();

        if (!title || !category) {
            this.showToast('Please fill required fields', 'error');
            return;
        }

        this.showLoading(true);

        try {
            let imageData = this.currentImage;
            
            // Keep existing image if editing without new upload
            if (editId && !this.currentImageFile) {
                const existing = this.gallery.find(item => item.id === editId);
                imageData = existing?.image || null;
            }

            const artworkData = {
                title,
                category,
                medium: medium || 'N/A',
                description: description || '',
                image: imageData,  // base64 data or null
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };

            if (editId) {
                await firebase.firestore().collection('gallery').doc(editId).update(artworkData);
                const index = this.gallery.findIndex(item => item.id === editId);
                if (index !== -1) {
                    this.gallery[index] = { ...this.gallery[index], ...artworkData };
                }
                this.showToast('Updated in cloud!');
            } else {
                artworkData.createdAt = firebase.firestore.FieldValue.serverTimestamp();
                const docRef = await firebase.firestore().collection('gallery').add(artworkData);
                this.gallery.unshift({ id: docRef.id, ...artworkData });
                this.showToast('Saved to cloud!');
            }

            // Backup to localStorage
            localStorage.setItem('imeeGallery', JSON.stringify(this.gallery));
            
            this.resetForm();
            this.renderGallery();
            this.updateStats();

        } catch (error) {
            console.error('Save error:', error);
            if (error.message.includes('document too large') || error.code === 'invalid-argument') {
                this.showToast('Image too large! Resize to under 800KB or use admin.js (local mode)', 'error');
            } else {
                this.showToast('Save failed. Check console.', 'error');
            }
        } finally {
            this.showLoading(false);
        }
    }

    async deleteArtwork(id) {
        const artwork = this.gallery.find(item => item.id === id);
        if (artwork) {
            this.deleteId = id;
            document.getElementById('deleteItemTitle').textContent = `"${artwork.title}"`;
            const modal = new bootstrap.Modal(document.getElementById('deleteModal'));
            modal.show();
        }
    }

    async confirmDelete() {
        if (!this.deleteId) return;

        // Check authentication
        const user = firebase.auth().currentUser;
        if (!user) {
            this.showToast('Please sign in first', 'error');
            return;
        }
        if (user.email !== 'imeeisanan143@gmail.com') {
            this.showToast('Not authorized to delete artworks', 'error');
            return;
        }

        this.showLoading(true);

        try {
            await firebase.firestore().collection('gallery').doc(this.deleteId).delete();
            this.gallery = this.gallery.filter(item => item.id !== this.deleteId);
            localStorage.setItem('imeeGallery', JSON.stringify(this.gallery));

            this.renderGallery();
            this.updateStats();
            this.showToast('Deleted from cloud!');

            const modal = bootstrap.Modal.getInstance(document.getElementById('deleteModal'));
            modal.hide();

        } catch (error) {
            console.error('Delete error:', error);
            this.showToast('Delete failed', 'error');
        } finally {
            this.showLoading(false);
            this.deleteId = null;
        }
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
        document.querySelector('.admin-card').scrollIntoView({ behavior: 'smooth' });
    }

    // ========================================
    // Image Handling (Base64)
    // ========================================
    
    handleImageUpload(file) {
        // Check file size (Firestore limit ~1MB per document)
        if (file.size > 800 * 1024) {
            this.showToast('Image too large! Max 800KB recommended. Consider resizing.', 'error');
        }

        this.currentImageFile = file;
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
        this.currentImageFile = null;
        document.getElementById('imagePreview').style.display = 'none';
        document.getElementById('removeImageBtn').style.display = 'none';
        document.getElementById('dropZone').style.display = 'block';
        document.getElementById('imageInput').value = '';
    }

    resetForm() {
        document.getElementById('galleryForm').reset();
        document.getElementById('editId').value = '';
        document.getElementById('submitBtn').innerHTML = '<i class="fas fa-save me-2"></i>Save to Cloud';
        document.getElementById('cancelBtn').style.display = 'none';
        this.currentImageFile = null;
        this.removeImage();
    }

    // ========================================
    // UI Methods (same as Firebase version)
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
                    <i class="fas fa-cloud"></i>
                    <h5>No Artworks in Cloud</h5>
                    <p>Add your first artwork</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = filtered.map(item => `
            <div class="gallery-item" data-id="${item.id}">
                <div class="row">
                    <div class="col-md-3">
                        ${item.image ? 
                            `<img src="${item.image}" alt="${item.title}" style="width: 100%; height: 150px; object-fit: cover; border-radius: 10px;">` :
                            `<div style="width: 100%; height: 150px; background: linear-gradient(135deg, #FCE4EC 0%, #F48FB1 100%); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: #AD1457; font-size: 3rem;"><i class="fas fa-image"></i></div>`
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
        document.querySelectorAll('.filter-tabs button').forEach(btn => btn.classList.remove('active'));
        event.target.classList.add('active');
        this.renderGallery();
    }

    updateStats() {
        document.getElementById('totalCount').textContent = this.gallery.length;
        document.getElementById('paintingsCount').textContent = this.gallery.filter(i => i.category === 'paintings').length;
        document.getElementById('sketchesCount').textContent = this.gallery.filter(i => i.category === 'sketches').length;
        document.getElementById('digitalCount').textContent = this.gallery.filter(i => i.category === 'digital').length;
    }

    showLoading(show) {
        this.loading = show;
        const btn = document.getElementById('submitBtn');
        if (show) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Saving...';
        } else {
            btn.disabled = false;
            btn.innerHTML = document.getElementById('editId').value ? 
                '<i class="fas fa-save me-2"></i>Update Artwork' : 
                '<i class="fas fa-save me-2"></i>Save to Cloud';
        }
    }

    exportGallery() {
        if (this.gallery.length === 0) {
            this.showToast('No artworks to export', 'error');
            return;
        }

        // Same export logic as before
        const galleryHTML = this.generateGalleryHTML();
        const completeHTML = this.generateCompleteHTML(galleryHTML);
        
        const blob = new Blob([completeHTML], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'index-updated.html';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('Exported successfully!');
    }

    generateGalleryHTML() {
        const categories = ['paintings', 'sketches', 'digital', 'mixed'];
        let html = '';
        html += this.generateTabContent('all', this.gallery);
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
                            `<div class="artwork-placeholder ${colorClass}"><i class="${iconClass}"></i><span>${item.title}${item.medium ? ` - ${item.medium}` : ''}</span></div>`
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
                        <div class="carousel-inner">${slides}</div>
                        <button class="carousel-control-prev" type="button" data-bs-target="#${carouselId}" data-bs-slide="prev"><span class="carousel-control-prev-icon"></span></button>
                        <button class="carousel-control-next" type="button" data-bs-target="#${carouselId}" data-bs-slide="next"><span class="carousel-control-next-icon"></span></button>
                    </div>
                    <div class="thumbnail-nav" id="${thumbsId}">${thumbnails}</div>
                </div>
            </div>
        `;
    }

    generateCompleteHTML(galleryContent) {
        // Same as admin-firebase.js
        return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Imee Isanan - Artist Portfolio</title><link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet"><link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet"><link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&family=Lato:wght@300;400;700&display=swap" rel="stylesheet"><style>:root{--primary-pink:#E91E63;--light-pink:#FCE4EC;--medium-pink:#F48FB1;--dark-pink:#AD1457;--soft-pink:#FFF0F5;--cream:#FFF5F7;--text-dark:#4A4A4A;--shadow:rgba(233,30,99,0.15)}*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Lato',sans-serif;color:var(--text-dark);background-color:var(--cream)}h1,h2,h3,h4,h5,h6{font-family:'Playfair Display',serif;color:var(--dark-pink)}.navbar{background:linear-gradient(135deg,var(--white) 0%,var(--soft-pink) 100%);box-shadow:0 2px 20px var(--shadow)}.navbar-brand{font-family:'Playfair Display',serif;font-size:1.5rem;color:var(--dark-pink)!important}.hero-section{min-height:100vh;background:linear-gradient(135deg,var(--soft-pink) 0%,var(--light-pink) 50%,var(--cream) 100%);padding-top:80px;display:flex;align-items:center}.hero-content h1{font-size:3.5rem;font-weight:700;color:var(--dark-pink)}.profile-image-container{padding:10px;background:white;border-radius:50%;box-shadow:0 20px 60px var(--shadow)}.profile-image{width:300px;height:300px;object-fit:cover;border-radius:50%}.btn-primary{background:linear-gradient(135deg,var(--primary-pink) 0%,var(--dark-pink) 100%);border:none;padding:0.8rem 2rem;border-radius:50px}.section-title{font-size:2.5rem;font-weight:600;color:var(--dark-pink)}.about-section{background:white;padding:3rem 0}.gallery-section{background:linear-gradient(180deg,var(--soft-pink) 0%,var(--cream) 100%);padding:3rem 0}.carousel-container{background:white;border-radius:25px;padding:2rem;box-shadow:0 20px 60px var(--shadow)}.artwork-display{display:flex;justify-content:center;align-items:center;min-height:400px}.artwork-display img{max-width:100%;max-height:400px;object-fit:contain;border-radius:15px}.thumbnail-nav{display:flex;justify-content:center;gap:1rem;margin-top:2rem}.thumb-item img{width:80px;height:80px;object-fit:cover;border-radius:15px}</style></head><body><nav class="navbar fixed-top"><div class="container"><a class="navbar-brand" href="#">Imee Isanan</a></div></nav><section class="hero-section"><div class="container"><div class="row align-items-center"><div class="col-lg-6"><h1>Imee Isanan</h1><p class="lead">Visual Artist from Samar</p></div><div class="col-lg-6"><div class="profile-image-container"><div style="width:300px;height:300px;background:linear-gradient(135deg,#F48FB1 0%,#E91E63 100%);border-radius:50%"></div></div></div></div></div></section><section id="gallery" class="gallery-section"><div class="container"><h2 class="section-title text-center">Art Gallery</h2><div class="tab-content">${galleryContent}</div></div></section><script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script></body></html>`;
    }

    formatCategory(category) {
        const map = { 'paintings': 'Paintings', 'sketches': 'Sketches', 'digital': 'Digital Art', 'mixed': 'Mixed Media' };
        return map[category] || category;
    }

    getCategoryColor(category) {
        const map = { 'paintings': '#E91E63', 'sketches': '#757575', 'digital': '#2196F3', 'mixed': '#FF9800' };
        return map[category] || '#E91E63';
    }

    getCategoryIcon(category) {
        const map = { 'paintings': 'fas fa-image', 'sketches': 'fas fa-pencil-alt', 'digital': 'fas fa-laptop', 'mixed': 'fas fa-layer-group' };
        return map[category] || 'fas fa-image';
    }

    showToast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        const toastId = 'toast' + Date.now();
        const bgColor = type === 'success' ? 'var(--primary-pink)' : '#f44336';
        
        container.insertAdjacentHTML('beforeend', `
            <div id="${toastId}" class="toast" role="alert" style="min-width: 300px;">
                <div class="toast-header" style="background: ${bgColor}; color: white;">
                    <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'} me-2"></i>
                    <strong class="me-auto">${type === 'success' ? 'Success' : 'Error'}</strong>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast"></button>
                </div>
                <div class="toast-body" style="color: var(--text-dark);">${message}</div>
            </div>
        `);
        
        const toast = new bootstrap.Toast(document.getElementById(toastId), { delay: 3000 });
        toast.show();
        document.getElementById(toastId).addEventListener('hidden.bs.toast', () => document.getElementById(toastId)?.remove());
    }
}

const galleryManager = new GalleryManagerFirestore();
