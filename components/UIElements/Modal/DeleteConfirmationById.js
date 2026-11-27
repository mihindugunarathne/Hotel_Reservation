import React, { useState } from "react";
import { Grid, IconButton, Tooltip, Typography } from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Modal from "@mui/material/Modal";
import BASE_URL from "Base/api";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import DeleteIcon from "@mui/icons-material/Delete";

const style = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: 400,
  bgcolor: "background.paper",
  boxShadow: 24,
  p: 3,
  borderRadius: 1,
};

export default function DeleteConfirmationById({ id, controller, fetchItems, open: controlledOpen, onClose: onCloseProp }) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const handleOpen = () => setInternalOpen(true);
  const handleClose = () => {
    if (!isControlled) setInternalOpen(false);
    onCloseProp?.();
  };

  const handleSubmit = () => {
    const token = localStorage.getItem("token");
    fetch(`${BASE_URL}/${controller}?id=${id}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    })
      .then((response) => response.json())
      .then((data) => {
        const sc = data.statusCode ?? data.StatusCode;
        const msg = data.message ?? data.Message ?? "";
        const ok = sc === 200 || sc === "SUCCESS" || sc === 1;
        if (ok) {
          toast.success(msg || "Deleted successfully!");
          fetchItems?.();
          handleClose();
        } else {
          toast.error(msg || "Failed to delete the item.");
        }
      })
      .catch((error) => {
        toast.error(error.message || "An error occurred.");
      });
  };

  return (
    <>
      {!isControlled && (
        <Tooltip title="Delete" placement="top">
          <IconButton onClick={handleOpen} aria-label="delete" size="small">
            <DeleteIcon color="error" fontSize="inherit" />
          </IconButton>
        </Tooltip>
      )}
      <Modal
        open={open}
        onClose={handleClose}
        aria-labelledby="modal-modal-title"
        aria-describedby="modal-modal-description"
      >
        <Box sx={style}>
          <Typography as="h5" sx={{ fontWeight: "500", fontSize: "16px", mb: "12px" }}>
            Are you sure you want to delete this?
          </Typography>
          <Box display="flex" justifyContent="flex-end" gap={2} mt={3}>
            <Button variant="outlined" color="primary" onClick={handleClose}>
              No
            </Button>
            <Button type="submit" variant="contained" color="error" onClick={handleSubmit}>
              Delete
            </Button>
          </Box>
        </Box>
      </Modal>
    </>
  );
}