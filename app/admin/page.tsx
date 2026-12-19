import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { TaanShell } from "@/components/layout/taan-shell";

export default function AdminPage() {
    return (
        <TaanShell>
            <AdminDashboard />
        </TaanShell>
    );
}