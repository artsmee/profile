/**
 * Imee Isanan - Artist Portfolio JavaScript
 * Handles carousel thumbnail navigation and UI interactions
 */

document.addEventListener('DOMContentLoaded', function() {
    
    // ========================================
    // Carousel Thumbnail Navigation
    // ========================================
    
    const carouselConfigs = [
        { carouselId: 'carouselAll', thumbsId: 'thumbnailsAll' },
        { carouselId: 'carouselPaintings', thumbsId: 'thumbnailsPaintings' },
        { carouselId: 'carouselSketches', thumbsId: 'thumbnailsSketches' },
        { carouselId: 'carouselDigital', thumbsId: 'thumbnailsDigital' },
        { carouselId: 'carouselMixed', thumbsId: 'thumbnailsMixed' }
    ];

    carouselConfigs.forEach(config => {
        initCarouselThumbnails(config.carouselId, config.thumbsId);
    });

    function initCarouselThumbnails(carouselId, thumbsId) {
        const carousel = document.getElementById(carouselId);
        const thumbnailContainer = document.getElementById(thumbsId);
        
        if (!carousel || !thumbnailContainer) return;

        const thumbnails = thumbnailContainer.querySelectorAll('.thumb-item');
        const bsCarousel = bootstrap.Carousel.getOrCreateInstance(carousel);

        // Handle thumbnail clicks
        thumbnails.forEach((thumb, index) => {
            thumb.addEventListener('click', function() {
                // Move carousel to the selected slide
                bsCarousel.to(index);
                
                // Update active thumbnail
                updateActiveThumbnail(thumbnails, index);
            });
        });

        // Handle carousel slide events
        carousel.addEventListener('slide.bs.carousel', function(event) {
            const nextIndex = event.to;
            updateActiveThumbnail(thumbnails, nextIndex);
        });

        // Handle carousel slid events (after transition)
        carousel.addEventListener('slid.bs.carousel', function(event) {
            const currentIndex = event.to;
            updateActiveThumbnail(thumbnails, currentIndex);
        });
    }

    function updateActiveThumbnail(thumbnails, activeIndex) {
        thumbnails.forEach((thumb, index) => {
            if (index === activeIndex) {
                thumb.classList.add('active');
            } else {
                thumb.classList.remove('active');
            }
        });
    }

    // ========================================
    // Tab Switching - Refresh Carousels
    // ========================================
    
    const galleryTabs = document.querySelectorAll('#galleryTabs button');
    
    galleryTabs.forEach(tab => {
        tab.addEventListener('shown.bs.tab', function(event) {
            const targetId = event.target.getAttribute('data-bs-target');
            
            // Get the carousel in the newly shown tab
            const tabPane = document.querySelector(targetId);
            if (tabPane) {
                const carousel = tabPane.querySelector('.carousel');
                if (carousel) {
                    // Reset carousel to first slide
                    const bsCarousel = bootstrap.Carousel.getOrCreateInstance(carousel);
                    bsCarousel.to(0);
                    
                    // Reset thumbnails
                    const thumbsContainer = tabPane.querySelector('.thumbnail-nav');
                    if (thumbsContainer) {
                        const thumbs = thumbsContainer.querySelectorAll('.thumb-item');
                        updateActiveThumbnail(thumbs, 0);
                    }
                }
            }
        });
    });

    // ========================================
    // Smooth Scroll for Navigation Links
    // ========================================
    
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            
            if (target) {
                const navbarHeight = document.querySelector('.navbar').offsetHeight;
                const targetPosition = target.offsetTop - navbarHeight - 20;
                
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    // ========================================
    // Navbar Background on Scroll
    // ========================================
    
    const navbar = document.querySelector('.navbar');
    
    function updateNavbar() {
        if (window.scrollY > 50) {
            navbar.style.background = 'rgba(255, 255, 255, 0.98)';
            navbar.style.boxShadow = '0 4px 30px rgba(233, 30, 99, 0.2)';
        } else {
            navbar.style.background = 'linear-gradient(135deg, var(--white) 0%, var(--soft-pink) 100%)';
            navbar.style.boxShadow = '0 2px 20px var(--shadow)';
        }
    }

    window.addEventListener('scroll', updateNavbar);

    // ========================================
    // Active Navigation Link on Scroll
    // ========================================
    
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link[href^="#"]');

    function updateActiveNavLink() {
        const scrollPos = window.scrollY + 100;
        
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.offsetHeight;
            const sectionId = section.getAttribute('id');
            
            if (scrollPos >= sectionTop && scrollPos < sectionTop + sectionHeight) {
                navLinks.forEach(link => {
                    link.classList.remove('active');
                    if (link.getAttribute('href') === `#${sectionId}`) {
                        link.classList.add('active');
                    }
                });
            }
        });
    }

    window.addEventListener('scroll', updateActiveNavLink);

    // ========================================
    // Parallax Effect for Hero Section
    // ========================================
    
    const heroSection = document.querySelector('.hero-section');
    
    function parallaxEffect() {
        if (window.innerWidth > 768) {
            const scrolled = window.pageYOffset;
            const rate = scrolled * 0.3;
            
            if (heroSection && scrolled < heroSection.offsetHeight) {
                heroSection.style.backgroundPositionY = `${rate}px`;
            }
        }
    }

    window.addEventListener('scroll', parallaxEffect);

    // ========================================
    // Touch/Swipe Support for Mobile
    // ========================================
    
    let touchStartX = 0;
    let touchEndX = 0;

    const carousels = document.querySelectorAll('.carousel');
    
    carousels.forEach(carousel => {
        carousel.addEventListener('touchstart', function(e) {
            touchStartX = e.changedTouches[0].screenX;
        }, false);

        carousel.addEventListener('touchend', function(e) {
            touchEndX = e.changedTouches[0].screenX;
            handleSwipe(carousel);
        }, false);
    });

    function handleSwipe(carousel) {
        const bsCarousel = bootstrap.Carousel.getInstance(carousel);
        if (!bsCarousel) return;

        const swipeThreshold = 50;
        const diff = touchStartX - touchEndX;

        if (Math.abs(diff) > swipeThreshold) {
            if (diff > 0) {
                // Swiped left - next slide
                bsCarousel.next();
            } else {
                // Swiped right - previous slide
                bsCarousel.prev();
            }
        }
    }

    // ========================================
    // Keyboard Navigation
    // ========================================
    
    document.addEventListener('keydown', function(e) {
        // Only if we're in the gallery section
        const gallerySection = document.getElementById('gallery');
        if (!gallerySection) return;
        
        const rect = gallerySection.getBoundingClientRect();
        const isInView = rect.top < window.innerHeight && rect.bottom > 0;
        
        if (isInView) {
            const activeTab = document.querySelector('.tab-pane.active');
            if (activeTab) {
                const carousel = activeTab.querySelector('.carousel');
                if (carousel) {
                    const bsCarousel = bootstrap.Carousel.getInstance(carousel);
                    if (bsCarousel) {
                        if (e.key === 'ArrowLeft') {
                            e.preventDefault();
                            bsCarousel.prev();
                        } else if (e.key === 'ArrowRight') {
                            e.preventDefault();
                            bsCarousel.next();
                        }
                    }
                }
            }
        }
    });

    // ========================================
    // Intersection Observer for Animations
    // ========================================
    
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);

    // Observe medium cards and contact items
    document.querySelectorAll('.medium-card, .contact-item').forEach(el => {
        observer.observe(el);
    });

    // ========================================
    // Gallery Tab Memory
    // ========================================
    
    // Store and restore active tab
    const galleryTabLinks = document.querySelectorAll('#galleryTabs [data-bs-toggle="pill"]');
    
    galleryTabLinks.forEach(tab => {
        tab.addEventListener('shown.bs.tab', function(e) {
            const activeTabId = e.target.id;
            localStorage.setItem('activeGalleryTab', activeTabId);
        });
    });

    // Restore active tab on page load
    const savedTab = localStorage.getItem('activeGalleryTab');
    if (savedTab) {
        const tabToActivate = document.getElementById(savedTab);
        if (tabToActivate) {
            const tab = new bootstrap.Tab(tabToActivate);
            tab.show();
        }
    }

    // ========================================
    // Dynamic Gallery Loading from Firebase (Cloud CMS)
    // ========================================
    
    let cmsModeActive = false;

    async function loadGalleryFromStorage() {
        // Try Firebase first
        if (typeof firebase !== 'undefined' && firebaseConfig.apiKey !== 'YOUR_API_KEY') {
            try {
                console.log('Connecting to Firebase...');
                console.log('Project ID:', firebaseConfig.projectId);
                
                const snapshot = await firebase.firestore().collection('gallery').orderBy('createdAt', 'desc').get();
                const gallery = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                
                console.log('✅ Firebase connected. Documents found:', gallery.length);
                
                if (gallery.length > 0) {
                    cmsModeActive = true;
                    renderDynamicGallery(gallery);
                    showCMSIndicator('cloud');
                    console.log('☁️ Gallery loaded from Firebase');
                    return;
                }
            } catch (error) {
                console.error('❌ Firebase load failed:', error.code, error.message);
                if (error.code === 'permission-denied') {
                    console.warn('Firestore rules are blocking access. Enable test mode in Firebase Console > Firestore Database > Rules');
                }
            }
        } else {
            console.log('Firebase not configured or unavailable');
        }

        // Fallback to localStorage
        const stored = localStorage.getItem('imeeGallery');
        if (!stored) return;

        const gallery = JSON.parse(stored);
        if (gallery.length === 0) return;

        cmsModeActive = true;
        renderDynamicGallery(gallery);
        showCMSIndicator('local');
        console.log('💾 Gallery loaded from localStorage:', gallery.length, 'items');
    }

    function showCMSIndicator(source) {
        const gallerySection = document.getElementById('gallery');
        const title = gallerySection.querySelector('.section-title');
        
        const badge = document.createElement('span');
        badge.className = 'badge rounded-pill ms-2';
        
        if (source === 'cloud') {
            badge.style.cssText = 'background: linear-gradient(135deg, #FF9800 0%, #F57C00 100%); font-size: 0.5em; vertical-align: middle;';
            badge.innerHTML = '<i class="fas fa-cloud me-1"></i>Cloud';
            badge.title = 'Gallery loaded from Firebase cloud';
        } else {
            badge.style.cssText = 'background: linear-gradient(135deg, #9C27B0 0%, #7B1FA2 100%); font-size: 0.5em; vertical-align: middle;';
            badge.innerHTML = '<i class="fas fa-palette me-1"></i>Gallery';
            badge.title = 'Gallery loaded from browser storage';
        }
        
        title.appendChild(badge);
    }

    function renderDynamicGallery(gallery) {
        const categories = ['paintings', 'sketches', 'digital', 'mixed'];
        const tabContent = document.getElementById('galleryTabContent');
        
        // Clear all existing tab panes
        tabContent.innerHTML = '';
        
        // Generate All tab content
        const allContent = generateTabContentHTML('all', gallery);
        tabContent.innerHTML += allContent;
        
        // Generate category tabs
        categories.forEach(category => {
            const items = gallery.filter(item => item.category === category);
            if (items.length > 0) {
                tabContent.innerHTML += generateTabContentHTML(category, items);
            } else {
                // Empty state for category
                tabContent.innerHTML += generateEmptyTabHTML(category);
            }
        });

        // Re-initialize carousels for dynamic content
        setTimeout(() => {
            categories.concat(['all']).forEach(category => {
                const carouselId = `carousel${category.charAt(0).toUpperCase() + category.slice(1)}`;
                const thumbsId = `thumbnails${category.charAt(0).toUpperCase() + category.slice(1)}`;
                initCarouselThumbnails(carouselId, thumbsId);
            });
        }, 100);
    }

    function generateTabContentHTML(category, items) {
        if (items.length === 0) return generateEmptyTabHTML(category);

        const carouselId = `carousel${category.charAt(0).toUpperCase() + category.slice(1)}`;
        const thumbsId = `thumbnails${category.charAt(0).toUpperCase() + category.slice(1)}`;
        const isActive = category === 'all' ? 'show active' : '';

        let slides = '';
        let thumbnails = '';

        items.forEach((item, index) => {
            const active = index === 0 ? 'active' : '';
            const iconClass = getCategoryIcon(item.category);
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

    function generateEmptyTabHTML(category) {
        const labels = {
            'paintings': 'Paintings',
            'sketches': 'Sketches', 
            'digital': 'Digital Art',
            'mixed': 'Mixed Media'
        };
        
        return `
            <div class="tab-pane fade" id="${category}" role="tabpanel">
                <div class="carousel-container text-center py-5">
                    <i class="fas fa-folder-open fa-3x mb-3" style="color: var(--medium-pink);"></i>
                    <h5>No ${labels[category]} Yet</h5>
                    <p class="text-muted">Add ${labels[category].toLowerCase()} in the <a href="admin.html">gallery manager</a></p>
                </div>
            </div>
        `;
    }

    function getCategoryIcon(category) {
        const map = {
            'paintings': 'fas fa-image',
            'sketches': 'fas fa-pencil-alt',
            'digital': 'fas fa-laptop',
            'mixed': 'fas fa-layer-group'
        };
        return map[category] || 'fas fa-image';
    }

    // Load dynamic gallery on page load (async)
    loadGalleryFromStorage().catch(err => console.log('Gallery loading skipped:', err.message));

    // ========================================
    // Admin Access Shortcut (Ctrl+Shift+M)
    // ========================================
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.shiftKey && e.key === 'M') {
            e.preventDefault();
            window.location.href = 'admin.html';
        }
    });

    // ========================================
    // Console Welcome Message
    // ========================================
    
    console.log('%c🌷 Imee Isanan - Artist Portfolio 🌷', 'color: #E91E63; font-size: 18px; font-weight: bold;');
    console.log('%cWelcome to the art portfolio of Imee Isanan from Samar!', 'color: #AD1457; font-size: 14px;');
    console.log('%c💡 Admin: Press Ctrl+Shift+M or click the footer cog icon to manage gallery', 'color: #9C27B0; font-size: 12px;');
    console.log('%c💡 Tip: Visit admin.html to manage gallery content', 'color: #4CAF50; font-size: 12px;');
    console.log('%c☁️ Firebase ready: Update firebase-config.js to enable cloud sync', 'color: #FF9800; font-size: 12px;');

});
