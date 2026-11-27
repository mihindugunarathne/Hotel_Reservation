import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { alpha } from "@mui/material/styles";
import {
  Box,
  Button,
  Card,
  CardActionArea,
  Chip,
  CircularProgress,
  Grid,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import SearchIcon from "@mui/icons-material/Search";
import FolderOpenOutlinedIcon from "@mui/icons-material/FolderOpenOutlined";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import BASE_URL from "Base/api";
import styles from "@/styles/PageTitle.module.css";
import { getTemplateCardVisual } from "@/components/ReportTemplate/templateCardVisuals";
import TemplatePreviewDialog from "@/components/ReportTemplate/TemplatePreviewDialog";

function EmptyState({ message, sx }) {
  return (
    <Box sx={{ textAlign: "center", py: 8, color: "text.secondary", ...sx }}>
      <FolderOpenOutlinedIcon sx={{ fontSize: 52, opacity: 0.4 }} />
      <Typography sx={{ mt: 1 }}>{message}</Typography>
    </Box>
  );
}

/**
 * Master–detail browser for report/screen templates.
 *   Left  : searchable list of modules (e.g. Inventory, Sales, ...)
 *   Right : the templates inside the selected module (click to open the editor)
 * The selected module is driven by the `?module=` query param (deep-linkable),
 * defaulting to the first module so content is shown immediately.
 *
 * When enableSequence (or enableSummarySequence) is true, templates with a
 * reportKey show a Sequence field. Lower numbers load / appear first in the module.
 */
export default function TemplateModuleBrowser({
  pageTitle,
  basePath,
  modules = [],
  emptyMessage,
  enableSequence = false,
  enableSummarySequence = false,
  sequenceHint = "Lower number loads first in this module",
}) {
  const router = useRouter();
  const sequenceEnabled = Boolean(enableSequence || enableSummarySequence);
  const [search, setSearch] = useState("");
  const [sequences, setSequences] = useState({});
  const [draftSequences, setDraftSequences] = useState({});
  const [loadingSequences, setLoadingSequences] = useState(false);
  const [savingKey, setSavingKey] = useState(null);
  const [previewTemplate, setPreviewTemplate] = useState(null);

  const queryKey =
    typeof router.query.module === "string" ? router.query.module : null;
  const activeKey =
    (queryKey && modules.some((m) => m.key === queryKey) && queryKey) ||
    modules[0]?.key ||
    null;
  const activeModule = modules.find((m) => m.key === activeKey) || null;

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return modules;
    return modules.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        (m.templates || []).some((t) => t.title.toLowerCase().includes(q))
    );
  }, [modules, search]);

  const selectModule = (key) =>
    router.push({ pathname: basePath, query: { module: key } }, undefined, {
      shallow: true,
    });
  const openTemplate = (path) => router.push(path);

  const loadSequences = useCallback(async () => {
    if (!sequenceEnabled) return;
    setLoadingSequences(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BASE_URL}/ReportTemplate/GetDisplaySequences`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      const data = await response.json().catch(() => []);
      const list = Array.isArray(data) ? data : Array.isArray(data?.result) ? data.result : [];
      const next = {};
      list.forEach((row) => {
        const key = row.reportKey ?? row.ReportKey;
        if (!key) return;
        const value = row.displaySequence ?? row.DisplaySequence;
        next[key] = value == null || value === "" ? "" : String(value);
      });
      setSequences(next);
      setDraftSequences(next);
    } catch (error) {
      console.error("Failed to load report template sequences", error);
    } finally {
      setLoadingSequences(false);
    }
  }, [sequenceEnabled]);

  useEffect(() => {
    loadSequences();
  }, [loadSequences]);

  const saveSequence = async (template) => {
    if (!template?.reportKey) return;
    const draft = draftSequences[template.reportKey];
    const current = sequences[template.reportKey] ?? "";
    const normalizedDraft = draft == null || String(draft).trim() === "" ? "" : String(draft).trim();
    if (normalizedDraft === (current ?? "")) return;

    let displaySequence = null;
    if (normalizedDraft !== "") {
      const parsed = Number(normalizedDraft);
      if (!Number.isInteger(parsed) || parsed < 1) {
        toast.error("Sequence must be a whole number of 1 or greater.");
        setDraftSequences((prev) => ({ ...prev, [template.reportKey]: current ?? "" }));
        return;
      }
      displaySequence = parsed;
    }

    setSavingKey(template.reportKey);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${BASE_URL}/ReportTemplate/UpdateDisplaySequence`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reportKey: template.reportKey,
          displaySequence,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || (data?.statusCode && data.statusCode !== 200)) {
        throw new Error(data?.message || "Failed to save sequence.");
      }
      const savedValue = displaySequence == null ? "" : String(displaySequence);
      setSequences((prev) => ({ ...prev, [template.reportKey]: savedValue }));
      setDraftSequences((prev) => ({ ...prev, [template.reportKey]: savedValue }));
      toast.success(
        displaySequence == null
          ? `${template.title || "Template"} sequence cleared.`
          : `${template.title || "Template"} sequence updated to ${displaySequence}.`
      );
    } catch (error) {
      toast.error(error?.message || "Failed to save sequence.");
      setDraftSequences((prev) => ({ ...prev, [template.reportKey]: current ?? "" }));
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <>
      <ToastContainer position="top-right" autoClose={3000} newestOnTop />
      <div className={styles.pageTitle}>
        <h1>{pageTitle}</h1>
        <ul>
          <li>
            <Link href="/report-template/screens-template/">Report Template</Link>
          </li>
          <li>{pageTitle}</li>
          {activeModule && <li>{activeModule.title}</li>}
        </ul>
      </div>

      {modules.length === 0 ? (
        <Paper sx={{ p: { xs: 2, md: 3 } }}>
          <EmptyState message={emptyMessage || "No templates available yet."} />
        </Paper>
      ) : (
        <Grid container spacing={2} alignItems="stretch">
          {/* Left: module list */}
          <Grid item xs={12} md={4} lg={3}>
            <Paper sx={{ p: 1.5, height: "100%" }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search modules..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  ),
                }}
                sx={{ mb: 1 }}
              />
              <Typography
                variant="overline"
                sx={{ px: 1, color: "text.secondary", letterSpacing: 0.6 }}
              >
                Modules
              </Typography>
              <List sx={{ maxHeight: { md: "62vh" }, overflowY: "auto", py: 0.5 }}>
                {filteredModules.length === 0 ? (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ px: 1.5, py: 2 }}
                  >
                    No modules match “{search}”.
                  </Typography>
                ) : (
                  filteredModules.map((module) => {
                    const count = module.templates?.length || 0;
                    const isActive = module.key === activeKey;
                    return (
                      <ListItemButton
                        key={module.key}
                        selected={isActive}
                        onClick={() => selectModule(module.key)}
                        sx={{
                          borderRadius: 1.5,
                          mb: 0.5,
                          borderLeft: "3px solid transparent",
                          "&.Mui-selected": {
                            bgcolor: (theme) =>
                              alpha(theme.palette.primary.main, 0.1),
                            borderLeftColor: "primary.main",
                            "&:hover": {
                              bgcolor: (theme) =>
                                alpha(theme.palette.primary.main, 0.16),
                            },
                          },
                        }}
                      >
                        <ListItemIcon sx={{ minWidth: 38 }}>
                          {module.icon ?? (
                            <Inventory2OutlinedIcon
                              fontSize="small"
                              color={isActive ? "primary" : "action"}
                            />
                          )}
                        </ListItemIcon>
                        <ListItemText
                          primary={module.title}
                          primaryTypographyProps={{
                            fontWeight: isActive ? 700 : 500,
                            fontSize: "0.9rem",
                          }}
                        />
                        <Chip
                          label={count}
                          size="small"
                          color={isActive ? "primary" : "default"}
                          variant={isActive ? "filled" : "outlined"}
                          sx={{ height: 20, minWidth: 26, fontSize: "0.7rem" }}
                        />
                      </ListItemButton>
                    );
                  })
                )}
              </List>
            </Paper>
          </Grid>

          {/* Right: templates of the selected module */}
          <Grid item xs={12} md={8} lg={9}>
            <Paper sx={{ p: { xs: 2, md: 3 }, height: "100%" }}>
              {activeModule ? (
                <>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.5,
                      mb: 2.5,
                      pb: 2,
                      borderBottom: "1px solid",
                      borderColor: "divider",
                    }}
                  >
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: 2,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        bgcolor: (theme) =>
                          alpha(theme.palette.primary.main, 0.1),
                        color: "primary.main",
                      }}
                    >
                      {activeModule.icon ?? <Inventory2OutlinedIcon />}
                    </Box>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                        {activeModule.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {(activeModule.templates?.length || 0)} print template
                        {(activeModule.templates?.length || 0) === 1 ? "" : "s"}
                        {sequenceEnabled
                          ? " · Sequence controls load order in this module"
                          : ""}
                      </Typography>
                    </Box>
                    {sequenceEnabled && loadingSequences && (
                      <CircularProgress size={20} />
                    )}
                  </Box>

                  {activeModule.templates?.length ? (
                    <Grid container spacing={2}>
                      {[...(activeModule.templates || [])]
                        .sort((a, b) => {
                          if (!sequenceEnabled) return 0;
                          const aRaw = draftSequences[a.reportKey] ?? sequences[a.reportKey];
                          const bRaw = draftSequences[b.reportKey] ?? sequences[b.reportKey];
                          const aSeq = aRaw === "" || aRaw == null ? null : Number(aRaw);
                          const bSeq = bRaw === "" || bRaw == null ? null : Number(bRaw);
                          const aHas = aSeq != null && Number.isFinite(aSeq);
                          const bHas = bSeq != null && Number.isFinite(bSeq);
                          if (aHas && bHas) return aSeq - bSeq;
                          if (aHas) return -1;
                          if (bHas) return 1;
                          return String(a.title || "").localeCompare(String(b.title || ""));
                        })
                        .map((template) => {
                        const showSequence =
                          sequenceEnabled && Boolean(template.reportKey);
                        const visual = getTemplateCardVisual(template);
                        const VisualIcon = visual.Icon;
                        return (
                          <Grid
                            item
                            xs={12}
                            sm={6}
                            md={4}
                            xl={3}
                            key={template.key}
                            sx={{ display: "flex" }}
                          >
                            <Card
                              variant="outlined"
                              sx={{
                                borderRadius: 2,
                                width: "100%",
                                height: "100%",
                                display: "flex",
                                flexDirection: "column",
                                overflow: "hidden",
                                borderColor: alpha(visual.color, 0.28),
                                transition: "border-color 0.18s ease, box-shadow 0.18s ease",
                                "&:hover": {
                                  borderColor: visual.color,
                                  boxShadow: `0 8px 20px ${alpha(visual.color, 0.22)}`,
                                },
                              }}
                            >
                              <CardActionArea
                                onClick={() =>
                                  template.reportKey
                                    ? setPreviewTemplate(template)
                                    : openTemplate(template.path)
                                }
                                sx={{
                                  p: 0,
                                  alignItems: "stretch",
                                  display: "flex",
                                  flexDirection: "column",
                                }}
                              >
                                <Box
                                  sx={{
                                    height: 56,
                                    position: "relative",
                                    overflow: "hidden",
                                    background: `linear-gradient(135deg, ${alpha(
                                      visual.color,
                                      0.42
                                    )} 0%, ${alpha(visual.color, 0.18)} 45%, ${alpha(
                                      visual.color,
                                      0.32
                                    )} 100%)`,
                                    borderBottom: `2px solid ${alpha(visual.color, 0.35)}`,
                                  }}
                                >
                                  <Box
                                    sx={{
                                      position: "absolute",
                                      right: -6,
                                      bottom: -8,
                                      opacity: 0.28,
                                      color: visual.color,
                                      lineHeight: 0,
                                    }}
                                  >
                                    <VisualIcon sx={{ fontSize: 72 }} />
                                  </Box>
                                  <Box
                                    sx={{
                                      position: "absolute",
                                      left: 12,
                                      top: "50%",
                                      transform: "translateY(-50%)",
                                      width: 34,
                                      height: 34,
                                      borderRadius: 1.25,
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      bgcolor: "#fff",
                                      color: visual.color,
                                      boxShadow: `0 2px 8px ${alpha(visual.color, 0.28)}`,
                                    }}
                                  >
                                    <VisualIcon sx={{ fontSize: 18 }} />
                                  </Box>
                                </Box>
                                <Box sx={{ p: 1.5, pb: showSequence ? 0.75 : 1.5, width: "100%" }}>
                                  <Typography
                                    title={template.title}
                                    sx={{
                                      fontWeight: 700,
                                      fontSize: "0.86rem",
                                      lineHeight: 1.3,
                                      display: "-webkit-box",
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: "vertical",
                                      overflow: "hidden",
                                      minHeight: "2.6em",
                                    }}
                                  >
                                    {template.title}
                                  </Typography>
                                  {template.description ? (
                                    <Typography
                                      variant="body2"
                                      color="text.secondary"
                                      title={template.description}
                                      sx={{
                                        mt: 0.2,
                                        lineHeight: 1.3,
                                        fontSize: "0.75rem",
                                        display: "-webkit-box",
                                        WebkitLineClamp: 1,
                                        WebkitBoxOrient: "vertical",
                                        overflow: "hidden",
                                      }}
                                    >
                                      {template.description}
                                    </Typography>
                                  ) : null}
                                  <Box
                                    sx={{
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "space-between",
                                      gap: 1,
                                      mt: 0.85,
                                    }}
                                  >
                                    <Box
                                      sx={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: 0.35,
                                        color: visual.color,
                                        fontSize: "0.72rem",
                                        fontWeight: 700,
                                      }}
                                    >
                                      <VisibilityOutlinedIcon sx={{ fontSize: 14 }} />
                                      Preview
                                    </Box>
                                    <Button
                                      size="small"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        openTemplate(template.path);
                                      }}
                                      sx={{
                                        minWidth: 0,
                                        px: 0.75,
                                        py: 0.15,
                                        fontSize: "0.72rem",
                                        fontWeight: 700,
                                        color: visual.color,
                                        textTransform: "none",
                                      }}
                                      endIcon={<ChevronRightIcon sx={{ fontSize: 14 }} />}
                                    >
                                      Editor
                                    </Button>
                                  </Box>
                                </Box>
                              </CardActionArea>
                              {showSequence && (
                                <Box
                                  sx={{
                                    px: 1.5,
                                    pb: 1.5,
                                    pt: 0,
                                    mt: "auto",
                                    width: "100%",
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                  onMouseDown={(e) => e.stopPropagation()}
                                >
                                  <TextField
                                    size="small"
                                    label="Sequence"
                                    type="number"
                                    fullWidth
                                    value={
                                      draftSequences[template.reportKey] ??
                                      sequences[template.reportKey] ??
                                      ""
                                    }
                                    disabled={savingKey === template.reportKey}
                                    inputProps={{ min: 1, step: 1 }}
                                    FormHelperTextProps={{
                                      sx: {
                                        mx: 0,
                                        mt: 0.4,
                                        lineHeight: 1.2,
                                        fontSize: "0.68rem",
                                      },
                                    }}
                                    helperText={sequenceHint}
                                    onChange={(e) =>
                                      setDraftSequences((prev) => ({
                                        ...prev,
                                        [template.reportKey]: e.target.value,
                                      }))
                                    }
                                    onBlur={() => saveSequence(template)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        e.currentTarget.blur();
                                      }
                                    }}
                                  />
                                </Box>
                              )}
                            </Card>
                          </Grid>
                        );
                      })}
                    </Grid>
                  ) : (
                    <EmptyState message="No templates available for this module yet." />
                  )}
                </>
              ) : (
                <EmptyState message="Select a module to manage its print templates." />
              )}
            </Paper>
          </Grid>
        </Grid>
      )}

      <TemplatePreviewDialog
        open={Boolean(previewTemplate)}
        template={previewTemplate}
        onClose={() => setPreviewTemplate(null)}
        onOpenEditor={openTemplate}
      />
    </>
  );
}
