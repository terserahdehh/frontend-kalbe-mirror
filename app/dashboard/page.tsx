import { Navbar } from "@/components/navbar_wave"
import RecentFeatures from "@/components/recent-feature"
import { Footer } from "@/components/footer"

import styles from "./page.module.css"

export default function Dashboard() {
    return (
        <div>
            <Navbar />

            <div className={styles.rfContainer}>
                <RecentFeatures />
            </div>

            <Footer />
        </div>
    )
}