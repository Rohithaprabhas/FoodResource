import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
    doc,
    setDoc,
    getDoc,
    addDoc,
    collection,
    query,
    onSnapshot,
    where,
    updateDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { auth, db } from "./firebase-config.js";

// Get HTML elements
const authForm = document.getElementById("authForm");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const roleInput = document.getElementById("role");
const authButton = document.getElementById("authButton");
const toggleAuth = document.getElementById("toggleAuth");
const authMessage = document.getElementById("authMessage");

// Registration is the default mode
let isLogin = false;

// Switch between Register and Login
toggleAuth.addEventListener("click", () => {
    isLogin = !isLogin;

    nameInput.disabled = isLogin;
    nameInput.required = !isLogin;
    nameInput.value = "";

    roleInput.disabled = isLogin;

    authButton.textContent = isLogin ? "Login" : "Register";

    toggleAuth.textContent = isLogin
        ? "Don't have an account? Register"
        : "Already have an account? Login";

    authMessage.textContent = "";
});

// Register or Login
authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const role = roleInput.value;

    authButton.disabled = true;
    authMessage.textContent = "Please wait...";

    try {

        if (!isLogin) {

            // Create new account
            const userCredential =
                await createUserWithEmailAndPassword(
                    auth,
                    email,
                    password
                );

            const user = userCredential.user;

            // Save user details in Firestore
            await setDoc(doc(db, "users", user.uid), {
                name: name,
                email: email,
                role: role,
                createdAt: serverTimestamp()
            });
            window.location.reload();

            authMessage.textContent =
                "Registration successful! Welcome to FoodRescue.";

        } else {

            // Login existing account
            await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            authMessage.textContent =
                "Login successful! Welcome back.";

        }

        authForm.reset();

    } catch (error) {

        console.error(error);

        authMessage.textContent = error.message;

    } finally {

        authButton.disabled = false;

    }
});
// Food Donation Functionality

const donationForm = document.getElementById("donationForm");
const donationMessage = document.getElementById("donationMessage");

donationForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const user = auth.currentUser;

    if (!user) {
        donationMessage.textContent =
            "Please login before donating food.";
        return;
    }

    const foodName = document.getElementById("foodName").value.trim();
    const quantity = Number(document.getElementById("quantity").value);
    const location = document.getElementById("location").value.trim();
    const preparedAt = document.getElementById("preparedAt").value;
    const pickupDeadline = document.getElementById("pickupDeadline").value;
    const storage = document.getElementById("storage").value.trim();
    const allergens = document.getElementById("allergens").value.trim();

    if (!Number.isInteger(quantity) || quantity < 1) {
        donationMessage.textContent = "Enter a valid quantity.";
        return;
    }

    if (!preparedAt || !pickupDeadline ||
        new Date(pickupDeadline) <= new Date(preparedAt)) {
        donationMessage.textContent =
            "Pickup deadline must be after preparation time.";
        return;
    }

    const submitButton = donationForm.querySelector("button");

    submitButton.disabled = true;
    donationMessage.textContent = "Posting your donation...";

    try {

        const userDoc = await getDoc(doc(db, "users", user.uid));

        if (!userDoc.exists() || userDoc.data().role !== "donor") {
            throw new Error("Only registered food donors can post donations.");
        }

        await addDoc(collection(db, "donations"), {

            foodName: foodName,
            quantity: quantity,
            location: location,
            preparedAt: preparedAt,
            pickupDeadline: pickupDeadline,
            storage: storage,
            allergens: allergens,

            donorId: user.uid,
            status: "available",
            createdAt: serverTimestamp()

        });

        donationMessage.textContent =
            "Food donation posted successfully!";

        donationForm.reset();

    } catch (error) {

        console.error(error);

        donationMessage.textContent = error.message;

    } finally {

        submitButton.disabled = false;

    }

});
// NGO Dashboard

const ngoDashboard = document.getElementById("ngoDashboard");
const donationList = document.getElementById("donationList");

let unsubscribeDonations = null;

onAuthStateChanged(auth, async (user) => {

    if (unsubscribeDonations) {
        unsubscribeDonations();
        unsubscribeDonations = null;
    }

    ngoDashboard.hidden = true;

    if (!user) return;

    try {
        const userSnapshot = await getDoc(
            doc(db, "users", user.uid)
        );

        if (!userSnapshot.exists()) return;

        const role = userSnapshot.data().role;

        if (role !== "ngo") return;

        ngoDashboard.hidden = false;
        donationList.textContent = "Loading donations...";

        const donationQuery = query(
            collection(db, "donations"),
            where("status", "==", "available")
        );

        unsubscribeDonations = onSnapshot(
            donationQuery,
            (snapshot) => {

                donationList.replaceChildren();

                if (snapshot.empty) {
                    donationList.textContent =
                        "No food donations available.";
                    return;
                }

                snapshot.forEach((donationDoc) => {

                    const food = donationDoc.data();

                    const card = document.createElement("div");
                    card.className = "donation-card";

                    const heading = document.createElement("h3");
                    heading.textContent = food.foodName;

                    const details = [
                        `Quantity: ${food.quantity}`,
                        `Location: ${food.location}`,
                        `Prepared: ${food.preparedAt}`,
                        `Pickup deadline: ${food.pickupDeadline}`,
                        `Storage: ${food.storage}`,
                        `Allergens: ${food.allergens || "Not specified"}`
                    ];

                    card.appendChild(heading);

                    details.forEach((detail) => {
                        const p = document.createElement("p");
                        p.textContent = detail;
                        card.appendChild(p);
                    });

                    const claimButton =
                        document.createElement("button");

                    claimButton.textContent = "Claim Food";

                    claimButton.addEventListener("click", async () => {

                        claimButton.disabled = true;
                        claimButton.textContent = "Claiming...";

                        try {
                            await updateDoc(
                                doc(db, "donations", donationDoc.id),
                                {
                                    status: "claimed",
                                    claimedBy: user.uid
                                }
                            );

                            alert("Food claimed successfully!");

                        } catch (error) {
                            console.error(error);
                            alert(error.message);

                            claimButton.disabled = false;
                            claimButton.textContent = "Claim Food";
                        }
                    });

                    card.appendChild(claimButton);
                    donationList.appendChild(card);

                });
            },
            (error) => {
                console.error(error);
                donationList.textContent =
                    "Unable to load donations: " + error.message;
            }
        );

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
});
// Donor Dashboard Functionality

const donorDashboard = document.getElementById("donorDashboard");
const claimedDonationList =
    document.getElementById("claimedDonationList");

let unsubscribeClaimed = null;

onAuthStateChanged(auth, async (user) => {

    if (unsubscribeClaimed) {
        unsubscribeClaimed();
        unsubscribeClaimed = null;
    }

    donorDashboard.hidden = true;

    if (!user) return;

    try {

        const userSnapshot = await getDoc(
            doc(db, "users", user.uid)
        );

        if (!userSnapshot.exists()) return;

        if (userSnapshot.data().role !== "donor") return;

        donorDashboard.hidden = false;
        claimedDonationList.textContent = "Loading donations...";

        const donorQuery = query(
            collection(db, "donations"),
            where("donorId", "==", user.uid)
        );

        unsubscribeClaimed = onSnapshot(
            donorQuery,
            (snapshot) => {

                claimedDonationList.replaceChildren();

                const claimedDonations = snapshot.docs.filter(
                    (item) => item.data().status === "claimed"
                );

                if (claimedDonations.length === 0) {
                    claimedDonationList.textContent =
                        "No claimed donations yet.";
                    return;
                }

                claimedDonations.forEach((item) => {

                    const food = item.data();

                    const card = document.createElement("div");
                    card.className = "donation-card";

                    const heading = document.createElement("h3");
                    heading.textContent = food.foodName;

                    const quantity = document.createElement("p");
                    quantity.textContent =
                        `Quantity: ${food.quantity}`;

                    const location = document.createElement("p");
                    location.textContent =
                        `Pickup location: ${food.location}`;

                    const button = document.createElement("button");
                    button.textContent = "Mark as Completed";

                    button.addEventListener("click", async () => {

                        button.disabled = true;
                        button.textContent = "Updating...";

                        try {

                            await updateDoc(
                                doc(db, "donations", item.id),
                                {
                                    status: "completed"
                                }
                            );

                            alert("Donation marked as completed!");

                        } catch (error) {

                            console.error(error);
                            alert(error.message);

                            button.disabled = false;
                            button.textContent = "Mark as Completed";
                        }
                    });

                    card.append(
                        heading,
                        quantity,
                        location,
                        button
                    );

                    claimedDonationList.appendChild(card);
                });
            },
            (error) => {
                console.error(error);
                claimedDonationList.textContent =
                    "Unable to load claimed donations.";
            }
        );

    } catch (error) {
        console.error(error);
    }
});
// Logout functionality

const ngoLogout = document.getElementById("ngoLogout");
const donorLogout = document.getElementById("donorLogout");

async function logoutUser() {
    try {
        await signOut(auth);
        alert("Logged out successfully!");
    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

ngoLogout.addEventListener("click", logoutUser);
donorLogout.addEventListener("click", logoutUser);