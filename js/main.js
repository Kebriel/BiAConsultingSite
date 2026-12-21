class SiteHeader extends HTMLElement {
  connectedCallback() {
    fetch('header.html') 
      .then(response => response.text())
      .then(data => {
        this.innerHTML = data;
        initHeaderNavigation(); 
      })
      .catch(err => console.error('Failed to load header:', err));
  }
}
customElements.define('site-header', SiteHeader);

/* ==========================================================================
   Header Navigation (desktop hover menus + mobile dropdown panel)
   ========================================================================== */

const MOBILE_NAV_QUERY = '(max-width: 900px)';
const isMobileNav = () => window.matchMedia(MOBILE_NAV_QUERY).matches;

function initHeaderNavigation() {
    const header = document.querySelector('header');
    if (!header) return;

    const menuToggle = header.querySelector('.menu-toggle');
    const nav = header.querySelector('nav');
    const navItems = Array.from(header.querySelectorAll('.nav-item'));

    const closeSubmenus = () => {
        navItems.forEach(item => {
            item.classList.remove('open');
            const link = item.querySelector('.nav-link');
            if (link) link.setAttribute('aria-expanded', 'false');
        });
    };

    const closeMobileMenu = () => {
        header.classList.remove('nav-open');
        if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
        closeSubmenus();
    };

    /* ----------------------------------------------------------------------
       Top-level nav links
       - Placeholder links (href="#") never navigate
       - On mobile, a link that owns a dropdown toggles it (accordion)
       ---------------------------------------------------------------------- */
    navItems.forEach(item => {
        const mainLink = item.querySelector('.nav-link');
        const dropdown = item.querySelector('.dropdown-menu');
        if (!mainLink) return;

        mainLink.addEventListener('click', (e) => {
            const href = mainLink.getAttribute('href') || '#';
            const isPlaceholder = href === '#';

            // Mobile: toggle the submenu instead of navigating
            if (dropdown && isMobileNav()) {
                e.preventDefault();

                const willOpen = !item.classList.contains('open');

                // Accordion behaviour: only one submenu open at a time
                navItems.forEach(other => {
                    if (other === item) return;
                    other.classList.remove('open');
                    const otherLink = other.querySelector('.nav-link');
                    if (otherLink) otherLink.setAttribute('aria-expanded', 'false');
                });

                item.classList.toggle('open', willOpen);
                mainLink.setAttribute('aria-expanded', String(willOpen));
                return;
            }

            // Desktop: just block placeholder links (dropdowns open on hover)
            if (isPlaceholder) e.preventDefault();
        });
    });

    document.querySelectorAll('a[href="#"]').forEach(link => {
        link.addEventListener('click', function(e) { e.preventDefault(); });
    });

    /* ----------------------------------------------------------------------
       Hamburger toggle
       ---------------------------------------------------------------------- */
    if (menuToggle && nav) {
        menuToggle.addEventListener('click', () => {
            const isOpen = header.classList.toggle('nav-open');
            menuToggle.setAttribute('aria-expanded', String(isOpen));
            if (!isOpen) closeSubmenus();
        });

        // Following a real link closes the panel
        nav.addEventListener('click', (e) => {
            const link = e.target.closest('a');
            if (!link) return;
            const href = link.getAttribute('href');
            if (href && href !== '#' && isMobileNav()) {
                closeMobileMenu();
            }
        });

        // Tapping outside the header closes the panel
        document.addEventListener('click', (e) => {
            if (!header.classList.contains('nav-open')) return;
            if (!header.contains(e.target)) closeMobileMenu();
        });

        // Escape closes the panel
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && header.classList.contains('nav-open')) {
                closeMobileMenu();
            }
        });

        // Going back to desktop resets every mobile-only state
        const mq = window.matchMedia(MOBILE_NAV_QUERY);
        const onBreakpointChange = (event) => {
            if (!event.matches) closeMobileMenu();
        };
        if (typeof mq.addEventListener === 'function') {
            mq.addEventListener('change', onBreakpointChange);
        } else if (typeof mq.addListener === 'function') {
            mq.addListener(onBreakpointChange);
        }
    }
}

/* ==========================================================================
   Testimonial Filtering
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    const filterBtns = document.querySelectorAll('.filter-btn');
    const testimonialCards = document.querySelectorAll('.testimonial-card');

    if (filterBtns.length > 0) {
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                const filterValue = btn.getAttribute('data-filter');
                
                testimonialCards.forEach(card => {
                    if (filterValue === 'all' || card.getAttribute('data-category') === filterValue) {
                        card.classList.remove('hidden');
                    } else {
                        card.classList.add('hidden');
                    }
                });
            });
        });
    }
});

/* ==========================================================================
   Scroll Indicators & Homepage Carousel
   ========================================================================== */

function setupScrollIndicators(container = document) {
    const quoteContents = container.querySelectorAll('.quote-content');

    quoteContents.forEach(content => {
        if (!content.parentElement.classList.contains('quote-wrapper')) {
            const wrapper = document.createElement('div');
            wrapper.className = 'quote-wrapper';
            content.parentNode.insertBefore(wrapper, content);
            wrapper.appendChild(content);
        }

        const wrapper = content.parentElement;

        const updateScrollState = () => {
            // If text doesn't overflow, hide all indicators and blur
            if (content.scrollHeight <= content.clientHeight + 2) {
                wrapper.classList.remove('is-scrollable', 'scrolled-down', 'at-bottom');
                return;
            }

            wrapper.classList.add('is-scrollable');
            const { scrollTop, scrollHeight, clientHeight } = content;
            
            // 1. Check if we have scrolled down at all (past 5px to account for rounding)
            if (scrollTop > 5) {
                wrapper.classList.add('scrolled-down');
            } else {
                wrapper.classList.remove('scrolled-down');
            }

            // 2. Check if we have reached the bottom (within 5px)
            if (scrollTop + clientHeight >= scrollHeight - 5) {
                wrapper.classList.add('at-bottom');
            } else {
                wrapper.classList.remove('at-bottom');
            }
        };

        requestAnimationFrame(updateScrollState);
        content.addEventListener('scroll', updateScrollState);
        window.addEventListener('resize', updateScrollState);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    // Setup for Testimonials Page
    document.fonts.ready.then(() => { setupScrollIndicators(); });

    // Setup for Homepage Carousel
    const carouselTrack = document.getElementById('home-carousel-track');
    if (carouselTrack) {
        fetch('testimonials.html')
            .then(response => response.ok ? response.text() : Promise.reject('Network error'))
            .then(html => {
                const parser = new DOMParser();
                const doc = parser.parseFromString(html, 'text/html');
                const testimonialCards = doc.querySelectorAll('.testimonial-card');
                
                carouselTrack.innerHTML = '';
                const displayLimit = 4;
                
                testimonialCards.forEach((card, index) => {
                    if (index >= displayLimit) return;

                    const quoteElement = card.querySelector('.testimonial-quote');
                    const avatarElement = card.querySelector('.author-avatar');
                    const nameElement = card.querySelector('.author-name');
                    const titleElement = card.querySelector('.author-title');

                    const quoteText = quoteElement ? quoteElement.innerHTML.trim() : '';
                    const avatarSrc = avatarElement ? avatarElement.getAttribute('src') : '';
                    const authorName = nameElement ? nameElement.textContent.trim() : '';
                    const authorTitle = titleElement ? titleElement.textContent.trim() : '';

                    const cardHTML = `
                        <div class="carousel-card">
                            <div class="quote-content">
                                <p class="carousel-quote">"${quoteText}"</p>
                            </div>
                            <div class="carousel-author">
                                <img src="${avatarSrc}" alt="${authorName}" class="carousel-avatar">
                                <div>
                                    <span class="carousel-name">${authorName}</span>
                                    <span class="carousel-role">${authorTitle}</span>
                                </div>
                            </div>
                        </div>
                    `;
                    carouselTrack.insertAdjacentHTML('beforeend', cardHTML);
                });

                document.fonts.ready.then(() => { setupScrollIndicators(carouselTrack); });
            })
            .catch(err => {
                console.error('Carousel error:', err);
                carouselTrack.innerHTML = '<p style="text-align:center; width:100%;">Unable to load testimonials.</p>';
            });
    }
});

/* ==========================================================================
   Contact Page: Rich Text Editor & Form Submission (EmailJS Integration)
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    const editorToolbar = document.querySelector('.editor-toolbar');
    const messageBox = document.getElementById('message');
    const contactForm = document.getElementById('contact-form');
    const sendBtn = document.getElementById('send-btn');
    const formContainer = document.getElementById('form-container');
    const successContainer = document.getElementById('success-container');
    const resetBtn = document.getElementById('reset-form-btn');

    // Your EmailJS Credentials
    const PUBLIC_KEY = "3ddflb_T8DT5hqQEJ"; 
    const SERVICE_ID = "service_11km8uw";
    const TEMPLATE_ID = "template_w24aiz5";

    // Initialize EmailJS (v4 Syntax)
    if (typeof emailjs !== 'undefined') {
        emailjs.init({ publicKey: PUBLIC_KEY });
    } else {
        console.error("EmailJS SDK failed to load.");
    }

    if (!editorToolbar || !messageBox || !contactForm) return;

    // 1. Update Toolbar State (Active Buttons)
    const updateToolbarState = () => {
        const commands = ['bold', 'italic', 'underline', 'strikeThrough'];
        commands.forEach(cmd => {
            const btn = document.querySelector(`.editor-toolbar button[data-command="${cmd}"]`);
            if (btn) {
                btn.classList.toggle('active', document.queryCommandState(cmd));
            }
        });
    };

    document.addEventListener('selectionchange', () => {
        const selection = window.getSelection();
        if (selection.rangeCount > 0 && messageBox.contains(selection.anchorNode)) {
            updateToolbarState();
        }
    });

    // 2. Toolbar Buttons
    editorToolbar.addEventListener('mousedown', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        e.preventDefault();
        
        const command = btn.getAttribute('data-command');
        messageBox.focus();
        document.execCommand(command, false, null);
        updateToolbarState();
    });

    // 3. Keyboard shortcuts
    messageBox.addEventListener('keydown', function(e) {
        if (e.ctrlKey || e.metaKey) {
            const key = e.key.toLowerCase();
            if (['b', 'i', 'u'].includes(key)) {
                e.preventDefault();
                const cmd = key === 'b' ? 'bold' : key === 'i' ? 'italic' : 'underline';
                document.execCommand(cmd, false, null);
                updateToolbarState();
                return;
            }
        }

        if (e.key === 'Tab') {
            e.preventDefault();
            document.execCommand('insertText', false, '    '); 
        }
    });

    // 4. Auto-expand editor
    messageBox.addEventListener('input', function() {
        if (this.scrollHeight > this.clientHeight) {
            this.style.height = this.scrollHeight + 'px';
        }
    });

    // 5. Form submission
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            if (messageBox.innerText.trim() === '') {
                alert("Please enter a message.");
                messageBox.focus();
                return;
            }

            // Set button to loading state
            sendBtn.classList.add('loading');
            sendBtn.disabled = true;
            
            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;
            const messageHTML = messageBox.innerHTML;

            // MATCH YOUR TEMPLATE VARIABLES EXACTLY HERE
            const templateParams = {
                name: name,
                email: email,
                message: messageHTML
            };

            // Send via EmailJS
            emailjs.send(SERVICE_ID, TEMPLATE_ID, templateParams)
                .then(function(response) {
                    console.log('SUCCESS!', response.status, response.text);
                    
                    formContainer.classList.add('hidden');
                    successContainer.classList.remove('hidden');
                    successContainer.style.display = 'block';
                    
                    contactForm.reset();
                    messageBox.innerHTML = '';
                    
                }, function(error) {
                    console.error('FAILED...', error);
                    // Better error reporting
                    let errorMsg = "Oops! There was a problem sending your message.\n";
                    if (error.status === 412) {
                        errorMsg += "Your Gmail connection has expired. Please go to EmailJS and 'Reconnect' your Gmail service.";
                    } else {
                        errorMsg += "Please check the console for details.";
                    }
                    alert(errorMsg);
                })
                .finally(() => {
                    sendBtn.classList.remove('loading');
                    sendBtn.disabled = false;
                });
        });
    }

    // 6. Reset Form Button
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            formContainer.classList.remove('hidden');
            successContainer.classList.add('hidden');
            
            successContainer.style.animation = 'none';
            void successContainer.offsetWidth; 
            successContainer.style.animation = null;
        });
    }
});

/* ==========================================================================
   Services / Subject Matter Expertise: Mobile Tap-to-Reveal Cards
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    const serviceItems = Array.from(document.querySelectorAll('.service-item'));
    if (!serviceItems.length) return;

    const mobileQuery = window.matchMedia('(max-width: 768px)');
    const isMobile = () => mobileQuery.matches;

    const closeAll = (except = null) => {
        serviceItems.forEach(item => {
            if (item === except) return;
            item.classList.remove('is-revealed');
        });
    };

    serviceItems.forEach(item => {
        // Listener sits on the whole card, so tapping the image, the
        // title area, or the hint all toggle the same reveal state.
        item.addEventListener('click', () => {
            if (!isMobile()) return;

            const willOpen = !item.classList.contains('is-revealed');

            // Single-open behaviour
            closeAll(item);
            item.classList.toggle('is-revealed', willOpen);

            if (willOpen) {
                const desc = item.querySelector('.service-desc');
                if (desc) desc.scrollTop = 0;
            }
        });
    });

    // Tapping anywhere outside a card closes the open one
    document.addEventListener('click', (e) => {
        if (!isMobile()) return;
        if (!e.target.closest('.service-item')) closeAll();
    });

    // Leaving mobile clears any mobile-only open state
    const handleBreakpoint = (event) => {
        if (!event.matches) closeAll();
    };
    if (typeof mobileQuery.addEventListener === 'function') {
        mobileQuery.addEventListener('change', handleBreakpoint);
    } else if (typeof mobileQuery.addListener === 'function') {
        mobileQuery.addListener(handleBreakpoint);
    }
});