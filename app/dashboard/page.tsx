"use client"

import { useEffect, useState } from "react";
import { Navbar } from "@/components/navbar_wave"
import RecentFeatures from "@/components/recent-feature"
import RecentFiles from "@/components/recent-files";
import ChatSuggestions from "@/components/chat-suggestions";
import { Footer } from "@/components/footer"

import styles from "./page.module.css"

export default function Dashboard() {
    const [username, setUsername] = useState("");

    useEffect(() => {
        async function fetchUser() {
        try {
            const res = await fetch(`/api/dashboard/user`, {
            credentials: "include",
            });
            
            console.log("User response status:", res.status)
            const text = await res.text()
            console.log("User response body:", text)
            
            if (!res.ok) throw new Error("Failed to fetch user info");
            const data = JSON.parse(text);
            if (data.username) setUsername(data.username);
        } catch (err) {
            console.error("Error fetching user:", err);
        }
        }

        fetchUser();
    }, []);
    
    return (
        <div className={styles.page}>
            <Navbar />
            
            <div className={styles.contentContainer}>
                <h1 className={styles.subtitle}>
                    Selamat datang {username}
                </h1>

                <div className={styles.rfContainer}>
                    <RecentFeatures />
                </div>

                <div className={styles.chatSuggestionsContainer}>
                    <ChatSuggestions />
                </div>

                <div className={styles.rfilesContainer}>
                    <RecentFiles />
                </div>
            </div>

            <footer className={styles.footer}>
                <Footer />
            </footer>
        </div>
    )
}