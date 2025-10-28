"use client"

import { useEffect, useState } from "react";
import { Navbar } from "@/components/navbar_wave"
import RecentFeatures from "@/components/recent-feature"
import RecentFiles from "@/components/recent-files";
import { Footer } from "@/components/footer"

import styles from "./page.module.css"

const DJANGO_BASE = process.env.NEXT_PUBLIC_DJANGO_BASE

export default function Dashboard() {
    const [username, setUsername] = useState("");

    useEffect(() => {
        async function fetchUser() {
        try {
            const res = await fetch(`${DJANGO_BASE}/dashboard/user`, {
                credentials: "include",
            });
            if (!res.ok) throw new Error("Failed to fetch user info");
            const data = await res.json();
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
                    Selamat datang { username }
                </h1>

                <div className={styles.rfContainer}>
                    <RecentFeatures />
                </div>

                <RecentFiles />
            </div>

            <Footer />
        </div>
    )
}