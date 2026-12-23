
const menuButton = document.getElementById("menuButton");
const closeButton = document.getElementById("closeButton");
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");

function openMenu() {
    sidebar.classList.add("active");
    overlay.classList.add("active");

    menuButton.setAttribute("aria-expanded", "true");
    sidebar.setAttribute("aria-hidden", "false");
}

function closeMenu() {
    sidebar.classList.remove("active");
    overlay.classList.remove("active");

    menuButton.setAttribute("aria-expanded", "false");
    sidebar.setAttribute("aria-hidden", "true");
}

menuButton.addEventListener("click", openMenu);

closeButton.addEventListener("click", closeMenu);

overlay.addEventListener("click", closeMenu);

const sidebarLinks = document.querySelectorAll(".sidebar a");

sidebarLinks.forEach(link => {
    link.addEventListener("click", closeMenu);
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeMenu();
    }
});

// PORTFOLIO CATEGORY SELECTION

const categoryCards = document.querySelectorAll(".category-card");
const galleries = document.querySelectorAll(".gallery");

categoryCards.forEach(card => {

    card.addEventListener("click", () => {

        const selectedCategory = card.dataset.category;

        // Hide all galleries
        galleries.forEach(gallery => {
            gallery.classList.remove("active");
        });

        // Show the selected gallery
        const selectedGallery = document.getElementById(selectedCategory);

        selectedGallery.classList.add("active");

        // Scroll to the gallery
        selectedGallery.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    });

});


// IMAGE LIGHTBOX

const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lightboxImage");

const lightboxClose = document.getElementById("lightboxClose");
const lightboxPrev = document.getElementById("lightboxPrev");
const lightboxNext = document.getElementById("lightboxNext");

let currentImages = [];
let currentImageIndex = 0;


// Open image
document.querySelectorAll(".gallery-grid img").forEach(image => {

    image.addEventListener("click", () => {

        const gallery = image.closest(".gallery");

        currentImages = Array.from(
            gallery.querySelectorAll(".gallery-grid img")
        );

        currentImageIndex = currentImages.indexOf(image);

        showLightboxImage();

        lightbox.classList.add("active");
        lightbox.setAttribute("aria-hidden", "false");

    });

});


// Display selected image
function showLightboxImage() {

    lightboxImage.src = currentImages[currentImageIndex].src;
    lightboxImage.alt = currentImages[currentImageIndex].alt;

}


// Close lightbox
function closeLightbox() {

    lightbox.classList.remove("active");
    lightbox.setAttribute("aria-hidden", "true");

}

lightboxClose.addEventListener("click", closeLightbox);


// Previous image
lightboxPrev.addEventListener("click", () => {

    currentImageIndex--;

    if (currentImageIndex < 0) {
        currentImageIndex = currentImages.length - 1;
    }

    showLightboxImage();

});


// Next image
lightboxNext.addEventListener("click", () => {

    currentImageIndex++;

    if (currentImageIndex >= currentImages.length) {
        currentImageIndex = 0;
    }

    showLightboxImage();

});


// Close when clicking the dark background
lightbox.addEventListener("click", event => {

    if (event.target === lightbox) {
        closeLightbox();
    }

});


// Keyboard controls
document.addEventListener("keydown", event => {

    if (!lightbox.classList.contains("active")) {
        return;
    }

    if (event.key === "Escape") {
        closeLightbox();
    }

    if (event.key === "ArrowRight") {
        lightboxNext.click();
    }

    if (event.key === "ArrowLeft") {
        lightboxPrev.click();
    }

});


// CONTACT FORM

const contactForm = document.getElementById("contactForm");
const formStatus = document.getElementById("formStatus");
const submitButton = contactForm.querySelector(".contact-submit");

contactForm.addEventListener("submit", async event => {

    event.preventDefault();
    submitButton.disabled = true;
    formStatus.textContent = "Sending...";

    try {
        const response = await fetch("/contact", {
            method: "POST",
            body: new URLSearchParams(new FormData(contactForm))
        });
        const result = await response.json();

        if (!response.ok) {
            formStatus.textContent = result.error;
            return;
        }

        contactForm.reset();
        formStatus.textContent = "Thank you. Your enquiry has been sent.";
    } catch {
        formStatus.textContent = "Sorry, your enquiry could not be sent. Please try again later.";
    } finally {
        submitButton.disabled = false;
    }

});
