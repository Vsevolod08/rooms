import { useState } from "react";
import { Container, Box } from "@mui/material";
import { Header } from "@/components/Header";
import { RoomsTable } from "@/components/RoomsTable";
import { BookingsTable } from "@/components/BookingsTable";
import { SettingsPanel } from "@/components/SettingsPanel";
import { ProfileDialog } from "@/components/ProfileDialog";
import { NotificationsDialog } from "@/components/NotificationsDialog";

import "./App.css";

function App() {
  const [active, setActive] = useState("catalog");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <>
      <Header
        activeNavId={active}
        onNavigate={setActive}
        onBellClick={() => setNotificationsOpen(true)}
        onProfileClick={() => setProfileOpen(true)}
      />
      <Container maxWidth="lg">
        <Box sx={{ my: 2 }}>
          {active === "catalog" && <RoomsTable />}
          {active === "bookings" && <BookingsTable />}
          {active === "settings" && <SettingsPanel />}
        </Box>
      </Container>
      <NotificationsDialog
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
      />
      <ProfileDialog open={profileOpen} onClose={() => setProfileOpen(false)} />
    </>
  );
}

export default App;
