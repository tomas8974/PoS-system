import React from "react";
import { Avatar, Menu, MenuItem, IconButton } from "@mui/material";
import { useAuth } from "../../context/AuthContext.jsx";

export function AvatarWithMenu({ name, ...props }) {
    const { logout } = useAuth()
    const [anchorEl, setAnchorEl] = React.useState(null);
    const open = Boolean(anchorEl);

    const handleOpen = (event) => {
        setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
        setAnchorEl(null);
    };

    const handleLogout = () => {
        handleClose();
        logout();
    };

    return (
        <>
            <IconButton onClick={handleOpen} size="small" sx={{ p: 0 }}>
                <Avatar alt={name} {...props}>
                    {name?.charAt(0) || ""}
                </Avatar>
            </IconButton>

            <Menu
                anchorEl={anchorEl}
                open={open}
                onClose={handleClose}
                anchorOrigin={{
                    vertical: "bottom",
                    horizontal: "right",
                }}
                transformOrigin={{
                    vertical: "top",
                    horizontal: "right",
                }}
            >
                <MenuItem onClick={handleLogout}>Logout</MenuItem>
            </Menu>
        </>
    );
}
