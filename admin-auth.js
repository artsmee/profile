/**
 * Admin Authentication Module
 * Google Sign-In with email restriction
 * Only imee.isanan143@gmail.com can access
 */

const ALLOWED_EMAIL = 'imeeisanan143@gmail.com';

class AdminAuth {
    constructor() {
        this.currentUser = null;
        this.auth = null;
        this.init();
    }

    async init() {
        // Wait for Firebase to load
        if (typeof firebase === 'undefined') {
            console.error('Firebase not loaded');
            return;
        }

        // Check if config is set
        if (firebaseConfig.apiKey === 'YOUR_API_KEY') {
            console.log('Firebase not configured - auth disabled');
            this.showAdminContent(); // Allow access in development
            return;
        }

        try {
            this.auth = firebase.auth();
            this.bindEvents();
            this.setupAuthStateListener();
            console.log('🔐 Admin auth initialized');
        } catch (error) {
            console.error('Auth initialization failed:', error);
            this.showError('Authentication failed to initialize');
        }
    }

    bindEvents() {
        // Google Sign In
        const googleBtn = document.getElementById('googleSignInBtn');
        if (googleBtn) {
            googleBtn.addEventListener('click', () => this.signInWithGoogle());
        }

        // Logout
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.signOut());
        }
    }

    setupAuthStateListener() {
        this.auth.onAuthStateChanged((user) => {
            if (user) {
                // User is signed in
                console.log('User signed in:', user.email);
                this.verifyUser(user);
            } else {
                // User is signed out
                console.log('No user signed in');
                this.showAuthOverlay();
            }
        });
    }

    async signInWithGoogle() {
        const provider = new firebase.auth.GoogleAuthProvider();
        provider.setCustomParameters({
            prompt: 'select_account'
        });

        try {
            const result = await this.auth.signInWithPopup(provider);
            const user = result.user;
            console.log('Google sign-in successful:', user.email);
            // Auth state listener will handle verification
        } catch (error) {
            console.error('Google sign-in error:', error);
            this.showError(this.getErrorMessage(error));
        }
    }

    verifyUser(user) {
        if (user.email === ALLOWED_EMAIL) {
            console.log('✅ Authorized email verified');
            this.currentUser = user;
            this.showAdminContent(user);
        } else {
            console.warn('❌ Unauthorized email:', user.email);
            this.showError(`Access denied. Email ${user.email} is not authorized.`);
            this.signOut();
        }
    }

    async signOut() {
        try {
            await this.auth.signOut();
            this.currentUser = null;
            console.log('Signed out');
        } catch (error) {
            console.error('Sign out error:', error);
        }
    }

    showAuthOverlay() {
        const overlay = document.getElementById('authOverlay');
        const content = document.getElementById('adminContent');
        
        if (overlay) overlay.style.display = 'flex';
        if (content) content.style.display = 'none';
        
        // Hide any previous errors
        const errorDiv = document.getElementById('authError');
        if (errorDiv) errorDiv.style.display = 'none';
    }

    showAdminContent(user = null) {
        const overlay = document.getElementById('authOverlay');
        const content = document.getElementById('adminContent');
        
        if (overlay) overlay.style.display = 'none';
        if (content) content.style.display = 'block';

        // Update user info bar
        if (user) {
            const emailDisplay = document.getElementById('userEmail');
            if (emailDisplay) emailDisplay.textContent = user.email;
        }

        // Initialize gallery manager if not already done
        if (typeof galleryManager !== 'undefined' && galleryManager.init) {
            // Already initialized
        }
    }

    showError(message) {
        const errorDiv = document.getElementById('authError');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
        }
    }

    getErrorMessage(error) {
        switch (error.code) {
            case 'auth/popup-blocked':
                return 'Popup was blocked. Please allow popups for this site.';
            case 'auth/popup-closed-by-user':
                return 'Sign-in was cancelled. Please try again.';
            case 'auth/account-exists-with-different-credential':
                return 'An account already exists with this email using a different sign-in method.';
            case 'auth/network-request-failed':
                return 'Network error. Please check your internet connection.';
            default:
                return error.message || 'Authentication failed. Please try again.';
        }
    }

    // Check if user is currently authenticated
    isAuthenticated() {
        return this.currentUser !== null;
    }

    // Get current user
    getCurrentUser() {
        return this.currentUser;
    }
}

// Initialize auth when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.adminAuth = new AdminAuth();
});
