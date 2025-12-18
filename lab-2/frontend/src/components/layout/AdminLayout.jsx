import React from "react";
import { AppBar, Toolbar, Typography, Box } from "@mui/material";
import { useNavigate, useLocation } from "react-router-dom";
import { AvatarWithMenu } from "../common/AvatarWithMenu";

const NAV_ITEMS = [
  { label: "Employee", path: "/admin/employee-management" },
  { label: "Business", path: "/admin/business-management" },
  { label: "Order", path: "/admin/order-management" },
  { label: "Catalogue", path: "/admin/catalogue-management" },
  { label: "Discounts", path: "/admin/discounts" },
  { label: "Taxes", path: "/admin/taxes" },
  { label: "Fees", path: "/admin/fees" },
  { label: "Stock", path: "/admin/stock" },
  { label: "Logs", path: "/admin/action-logs" },
];

export default function AdminLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <Box sx={{ flexGrow: 1, bgcolor: "#fafafa", minHeight: "100vh" }}>
      <AppBar
        position="static"
        color="default"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: "divider", px: 10 }}
      >
        <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
          <Typography
            variant="h6"
            sx={{ fontWeight: "bold", cursor: "pointer" }}
            onClick={() => navigate("/")}
          >
            LOGO
          </Typography>

          <Box sx={{ display: "flex", gap: 4 }}>
            {NAV_ITEMS.map((item) => (
              <Typography
                key={item.label}
                variant="body1"
                sx={{
                  cursor: "pointer",
                  "&:hover": { color: "primary.main" },
                  fontWeight: 500,
                  textDecoration:
                    location.pathname === item.path ? "underline" : "none",
                }}
                onClick={() => navigate(item.path)}
              >
                {item.label}
              </Typography>
            ))}
          </Box>

          <AvatarWithMenu />
        </Toolbar>
      </AppBar>

      <Box sx={{ px: 10, mt: 6 }}>{children}</Box>
    </Box>
  );
}
