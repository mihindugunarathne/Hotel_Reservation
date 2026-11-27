import React, { useEffect, useState } from "react";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import styles from "@/components/_App/ControlPanelModal/DarkAndLightMode.module.css";
import {
  PAGE_ZOOM_DEFAULT,
  PAGE_ZOOM_EVENT,
  PAGE_ZOOM_MAX,
  PAGE_ZOOM_MIN,
  adjustPageZoom,
  applyPageZoom,
  clampPageZoom,
  readPageZoom,
} from "@/components/utils/pageZoom";

const PageZoom = () => {
  const [zoom, setZoom] = useState(PAGE_ZOOM_DEFAULT);

  useEffect(() => {
    setZoom(readPageZoom());

    const handleZoom = (event) => {
      setZoom(clampPageZoom(event.detail));
    };

    window.addEventListener(PAGE_ZOOM_EVENT, handleZoom);
    return () => window.removeEventListener(PAGE_ZOOM_EVENT, handleZoom);
  }, []);

  return (
    <div className={styles.darkModeBox}>
      <h3>Page Size</h3>
      <Typography variant="body2" sx={{ mb: 1.5 }}>
        This tab only. Keep the browser zoom at 100%.
      </Typography>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Button
          onClick={() => adjustPageZoom(-1)}
          variant="contained"
          disabled={zoom <= PAGE_ZOOM_MIN}
          sx={{ textTransform: "capitalize" }}
          className="whiteColor"
        >
          Zoom out
        </Button>
        <Typography sx={{ minWidth: 52, textAlign: "center", fontWeight: 600 }}>
          {zoom}%
        </Typography>
        <Button
          onClick={() => adjustPageZoom(1)}
          variant="contained"
          disabled={zoom >= PAGE_ZOOM_MAX}
          sx={{ textTransform: "capitalize" }}
          className="whiteColor"
        >
          Zoom in
        </Button>
        <Button
          onClick={() => applyPageZoom(PAGE_ZOOM_DEFAULT)}
          variant="outlined"
          disabled={zoom === PAGE_ZOOM_DEFAULT}
          sx={{ textTransform: "capitalize" }}
        >
          Reset
        </Button>
      </Box>
    </div>
  );
};

export default PageZoom;
