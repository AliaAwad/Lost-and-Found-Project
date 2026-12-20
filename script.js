
/* =========================================
   FINDIT - LOST & FOUND
   AWS Serverless Integration
========================================= */

/* 1. API CONFIGURATION */

const API_BASE_URL =
    "https://01irrq7sof.execute-api.us-east-1.amazonaws.com";

const itemForm = document.getElementById("item-form");
const imageInput = document.getElementById("item-image");
const imagePreview = document.getElementById("image-preview");
const formStatus = document.getElementById("form-status");
const submitButton = itemForm.querySelector(
    'button[type="submit"]'
);

/* 2. IMAGE VALIDATION AND PREVIEW */

const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

const maxSize = 5 * 1024 * 1024;

let currentImageURL = null;

imageInput.addEventListener("change", function () {
    const file = imageInput.files[0];

    if (currentImageURL) {
        URL.revokeObjectURL(currentImageURL);
        currentImageURL = null;
    }

    if (!file) {
        imagePreview.src = "";
        imagePreview.hidden = true;
        return;
    }

    if (!allowedTypes.includes(file.type)) {
        showMessage(
            "Please upload a JPG, PNG or WEBP image.",
            "#dc2626"
        );

        imageInput.value = "";
        imagePreview.hidden = true;
        return;
    }

    if (file.size > maxSize) {
        showMessage(
            "Image must be smaller than 5 MB.",
            "#dc2626"
        );

        imageInput.value = "";
        imagePreview.hidden = true;
        return;
    }

    currentImageURL = URL.createObjectURL(file);

    imagePreview.src = currentImageURL;
    imagePreview.hidden = false;

    showMessage("", "");
});


/* 3. REQUEST A TEMPORARY S3 UPLOAD URL */

async function requestUploadURL(file) {

    const response = await fetch(
        `${API_BASE_URL}/upload-url`,
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                fileName: file.name,
                contentType: file.type
            })
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "Could not generate upload URL."
        );
    }

    return data;
}


/* 4. UPLOAD IMAGE DIRECTLY TO S3 */

async function uploadImage(uploadUrl, file) {

    const response = await fetch(uploadUrl, {
        method: "PUT",

        headers: {
            "Content-Type": file.type
        },

        body: file
    });

    if (!response.ok) {
        throw new Error(
            "Image upload failed. Please try again."
        );
    }

}


/* 5. SAVE ITEM DETAILS TO DYNAMODB */

async function saveItem(itemData) {

    const response = await fetch(
        `${API_BASE_URL}/items`,
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(itemData)
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message || "Could not save your report."
        );
    }

    return data;
}


/* 6. FORM SUBMISSION */

itemForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const itemName =
        document.getElementById("item-name").value.trim();

    const category =
        document.getElementById("item-category").value;

    const description =
        document.getElementById("item-description").value.trim();

    const location =
        document.getElementById("item-location").value.trim();

    const date =
        document.getElementById("item-date").value;

    const reportType =
        document.getElementById("report-type").value;

    const imageFile = imageInput.files[0];

    // Validate photograph

    if (!imageFile) {
        showMessage(
            "Please upload a photograph.",
            "#dc2626"
        );
        return;
    }

    if (
        !allowedTypes.includes(imageFile.type) ||
        imageFile.size > maxSize
    ) {
        showMessage(
            "Please select a valid image smaller than 5 MB.",
            "#dc2626"
        );
        return;
    }

    // Validate required information

    if (
        !itemName ||
        !category ||
        !description ||
        !location ||
        !date ||
        !reportType
    ) {
        showMessage(
            "Please complete all required fields.",
            "#dc2626"
        );
        return;
    }

    try {

        submitButton.disabled = true;
        submitButton.textContent = "Uploading...";

        showMessage(
            "Preparing your photograph...",
            "#2563eb"
        );

        // STEP 1: Request a temporary upload URL

        const uploadData = await requestUploadURL(imageFile);

        // STEP 2: Upload photograph to S3

        showMessage(
            "Uploading your photograph...",
            "#2563eb"
        );

        await uploadImage(
            uploadData.uploadUrl,
            imageFile
        );

        // STEP 3: Prepare item information

        const itemData = {
            itemName: itemName,
            category: category,
            description: description,
            location: location,
            date: date,
            reportType: reportType,
            imageKey: uploadData.imageKey
        };

        // STEP 4: Save information to DynamoDB

        showMessage(
            "Saving your report...",
            "#2563eb"
        );

        const savedItem = await saveItem(itemData);

        console.log(
            "FindIt report saved successfully:",
            savedItem
        );

        // STEP 5: Display confirmation

        showMessage(
            "Your report has been submitted successfully!",
            "#16a34a"
        );

        // Reset the form

        itemForm.reset();

        if (currentImageURL) {
            URL.revokeObjectURL(currentImageURL);
            currentImageURL = null;
        }

        imagePreview.src = "";
        imagePreview.hidden = true;

    } catch (error) {

        console.error("FindIt submission error:", error);

        showMessage(
            error.message ||
            "Something went wrong. Please try again.",
            "#dc2626"
        );

    } finally {

        submitButton.disabled = false;
        submitButton.textContent = "Submit Report →";

    }

});


/* 7. STATUS MESSAGE FUNCTION */

function showMessage(message, colour) {

    formStatus.textContent = message;
    formStatus.style.color = colour;

}
