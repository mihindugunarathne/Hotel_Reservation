import React, { useEffect, useMemo, useState } from "react";
import Grid from "@mui/material/Grid";
import Link from "next/link";
import styles from "@/styles/PageTitle.module.css";
import {
  Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography,
  IconButton, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField,
  Box, FormControlLabel, Switch, Tabs, Tab, Stack, MenuItem, Pagination, FormControl, InputLabel, Select, Alert,
} from "@mui/material";
import { Search, StyledInputBase } from "@/styles/main/search-styles";
import BASE_URL from "Base/api";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import AccessDenied from "@/components/UIElements/Permission/AccessDenied";
import IsPermissionEnabled from "@/components/utils/IsPermissionEnabled";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";

const CATEGORY_ID = "351";
const IMAGE_SLOTS = [
  { slot: 1, label: "Hero" },
  { slot: 2, label: "Supporting image 1" },
  { slot: 3, label: "Supporting image 2" },
  { slot: 4, label: "Supporting image 3" },
  { slot: 5, label: "Supporting image 4" },
];
const emptyImages = () => IMAGE_SLOTS.map((s) => ({ ...s, url: "", alt: "" }));
const emptyForm = () => ({
  title: "", slug: "", excerpt: "", author: "Luxora Serene Travel Team", reviewer: "", showReviewer: false,
  blocks: [], faqs: [], ctaText: "Design your Sri Lanka journey", ctaHref: "/packages/planner",
  seoTitle: "", metaDescription: "", canonicalUrl: "", robots: "index", ogTitle: "", ogDescription: "",
  twitterCard: "summary_large_image", primaryKeyword: "", secondaryTopics: "", enableFaqSchema: false,
  isPublished: true, displayOrder: 0, images: emptyImages(),
});
const isOk = (res) => [200, 1, "SUCCESS", "200"].includes(res?.statusCode ?? res?.StatusCode);
const messageFrom = (data, text, status, fallback) => {
  const direct = data?.message ?? data?.Message;
  if (typeof direct === "string" && direct.trim()) return direct.trim();
  const errors = data?.errors || data?.Errors;
  if (errors && typeof errors === "object") {
    const lines = Object.entries(errors).flatMap(([key, value]) => (Array.isArray(value) ? value : [value]).filter(Boolean).map((item) => `${key}: ${item}`));
    if (lines.length) return lines.join(" ");
  }
  if (typeof data?.title === "string" && data.title.trim()) return data.title.trim();
  const snippet = text && !text.trim().startsWith("<") ? text.trim().slice(0, 240) : "";
  return snippet ? `${fallback} (HTTP ${status}): ${snippet}` : `${fallback} (HTTP ${status}).`;
};
const readApi = async (response, fallback) => {
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!response.ok || (data && !isOk(data))) return { data, error: messageFrom(data, text, response.status, fallback) };
  return { data, error: "" };
};
const authJson = () => ({ Authorization: `Bearer ${localStorage.getItem("token") || ""}`, "Content-Type": "application/json" });
const unwrap = (data) => data?.result ?? data?.Result ?? data;

export default function TravelBlogs() {
  if (typeof window !== "undefined") sessionStorage.setItem("category", CATEGORY_ID);
  const { navigate, create, update, remove } = IsPermissionEnabled(CATEGORY_ID);
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [editingId, setEditingId] = useState(0);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const load = async () => {
    try {
      const response = await fetch(`${BASE_URL}/TravelBlogs/GetAllBlogs`, { headers: authJson() });
      const { data, error } = await readApi(response, "Could not load blogs");
      if (error) return toast.error(error);
      const list = unwrap(data);
      setRows(Array.isArray(list) ? list : []);
    } catch (err) { toast.error(err?.message ? `Could not load blogs. ${err.message}` : "Could not load blogs."); }
  };
  useEffect(() => { if (navigate) load(); }, [navigate]);

  const filtered = useMemo(() => rows.filter((row) => {
    const q = search.trim().toLowerCase();
    const matches = !q || (row.title || "").toLowerCase().includes(q) || (row.slug || "").toLowerCase().includes(q);
    const state = status === "all" || (status === "active" ? row.isPublished : !row.isPublished);
    return matches && state;
  }), [rows, search, status]);
  const pageRows = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const addBlock = (type) => {
    const block = type === "table"
      ? { type, title: "", headers: ["", ""], rows: [["", ""]] }
      : type === "callout"
        ? { type, title: "", text: "" }
        : { type, text: "" };
    setForm((prev) => ({ ...prev, blocks: [...prev.blocks, block] }));
  };
  const updateBlock = (index, patch) => {
    setForm((prev) => ({ ...prev, blocks: prev.blocks.map((block, i) => (i === index ? { ...block, ...patch } : block)) }));
  };
  const removeBlock = (index) => setForm((prev) => ({ ...prev, blocks: prev.blocks.filter((_, i) => i !== index) }));
  const insertLink = (index, internal) => {
    const label = window.prompt("Link label", internal ? "Packages" : "");
    if (!label?.trim()) return;
    const href = internal
      ? window.prompt("Path: /packages, /destinations, /packages/planner or /about", "/packages")
      : window.prompt("Full URL (opens in a new tab)", "https://");
    if (!href?.trim()) return;
    const current = form.blocks[index]?.text || "";
    const spacer = current && !current.endsWith(" ") ? " " : "";
    updateBlock(index, { text: `${current}${spacer}[${label.trim()}](${href.trim()})` });
  };

  const openEdit = async (id) => {
    try {
      const response = await fetch(`${BASE_URL}/TravelBlogs/GetBlogById?id=${id}`, { headers: authJson() });
      const { data, error } = await readApi(response, "Could not open the article");
      if (error) return toast.error(error);
    const row = unwrap(data);
    setEditingId(row.id);
    setForm({
      ...emptyForm(), ...row, reviewer: row.reviewer || "", canonicalUrl: row.canonicalUrl || "",
      blocks: row.blocks || [], faqs: row.faqs || [],
      images: emptyImages().map((slot) => {
        const found = (row.images || []).find((img) => img.slot === slot.slot);
        return found ? { ...slot, url: found.url || "", alt: found.alt || "" } : slot;
      }),
    });
    setTab(0);
    setOpen(true);
    } catch (err) {
      toast.error(err?.message ? `Could not open the article. ${err.message}` : "Could not open the article.");
    }
  };

  const save = async () => {
    if (!form.title.trim()) return toast.error("Title is required.");
    if (!form.images.some((img) => img.slot === 1 && img.url)) {
      setTab(1);
      return toast.error("Image is required. Upload the hero image.");
    }
    if (!(form.blocks || []).some((block) => block.type === "p" && String(block.text || "").trim())) {
      setTab(0);
      return toast.error("Detail is required. Add a paragraph.");
    }
    if ((form.faqs || []).some((faq) => Boolean(String(faq.question || "").trim()) !== Boolean(String(faq.answer || "").trim()))) {
      return toast.error("Each FAQ needs both a question and an answer, or remove the unfinished one.");
    }
    const limits = [
      [form.title, 220, "Title"], [form.slug, 180, "Slug"], [form.excerpt, 500, "Excerpt"],
      [form.author, 160, "Author"], [form.ctaText, 200, "Call to action"], [form.ctaHref, 500, "Call to action link"],
      [form.seoTitle, 220, "SEO title"], [form.metaDescription, 320, "Meta description"],
    ];
    const tooLong = limits.find(([value, max]) => String(value || "").trim().length > max);
    if (tooLong) return toast.error(`${tooLong[2]} must be ${tooLong[1]} characters or fewer.`);
    setSaving(true);
    try {
      const response = await fetch(`${BASE_URL}/TravelBlogs/SaveBlog`, {
        method: "POST", headers: authJson(),
        body: JSON.stringify({ ...form, id: editingId, displayOrder: Number(form.displayOrder) || 0, images: form.images.map((img) => ({ ...img, url: img.url || null })) }),
      });
      const { data, error } = await readApi(response, "Could not save the article");
      if (error) return toast.error(error);
      toast.success("Article saved.");
      setOpen(false);
      load();
    } catch (err) { toast.error(err?.message ? `Could not save the article. ${err.message}` : "Could not save the article."); }
    finally { setSaving(false); }
  };

  const uploadSlot = async (slot, file) => {
    if (!file) return;
    const body = new FormData();
    body.append("File", file);
    try {
      const response = await fetch(`${BASE_URL}/TravelBlogs/UploadBlogImage`, { method: "POST", headers: { Authorization: `Bearer ${localStorage.getItem("token") || ""}` }, body });
      const { data, error } = await readApi(response, "Could not upload the image");
      if (error) return toast.error(error);
      const url = unwrap(data)?.url;
      setForm((prev) => ({ ...prev, images: prev.images.map((img) => img.slot === slot ? { ...img, url: url || img.url } : img) }));
    } catch (err) {
      toast.error(err?.message ? `Could not upload the image. ${err.message}` : "Could not upload the image.");
    }
  };

  if (!navigate) return <AccessDenied />;

  return (
    <>
      <div className={styles.pageTitle}>
        <h1>Blogs</h1>
        <ul>
          <li><Link href="/">Dashboard</Link></li>
          <li>Travel</li>
          <li><Link href="/travel/blogs/">Blogs</Link></li>
        </ul>
      </div>
      <ToastContainer />
      <Grid container rowSpacing={1} columnSpacing={1}>
        <Grid item xs={12} lg={4}>
          <Search className="search-form">
            <StyledInputBase placeholder="Search here.." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} />
          </Search>
        </Grid>
        <Grid item xs={12} lg={8} mb={1} display="flex" justifyContent="end" alignItems="center" gap={1}>
          <FormControl size="small" sx={{ width: 160 }}>
            <InputLabel>Status</InputLabel>
            <Select value={status} label="Status" onChange={(e) => { setStatus(e.target.value); setPage(0); }}>
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="active">Published</MenuItem>
              <MenuItem value="inactive">Draft</MenuItem>
            </Select>
          </FormControl>
          {create && <Button variant="outlined" onClick={() => { setEditingId(0); setForm(emptyForm()); setTab(0); setOpen(true); }}>+ add new</Button>}
        </Grid>
        <Grid item xs={12}>
          <TableContainer component={Paper}>
            <Table className="dark-table" size="small">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Order</TableCell>
                  <TableCell>Cover</TableCell>
                  <TableCell>Title</TableCell>
                  <TableCell>Slug</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pageRows.length === 0 ? (
                  <TableRow><TableCell colSpan={7} align="center"><Typography color="textSecondary">No articles yet. Click &quot;+ add new&quot; to create one.</Typography></TableCell></TableRow>
                ) : pageRows.map((row, idx) => (
                  <TableRow key={row.id} hover>
                    <TableCell>{page * rowsPerPage + idx + 1}</TableCell>
                    <TableCell>{row.displayOrder}</TableCell>
                    <TableCell>{row.coverImageUrl ? <img src={row.coverImageUrl} alt="" style={{ width: 56, height: 40, objectFit: "cover", borderRadius: 4 }} /> : "-"}</TableCell>
                    <TableCell>{row.title}</TableCell>
                    <TableCell>{row.slug}</TableCell>
                    <TableCell>{row.isPublished ? <span className="successBadge">Published</span> : <span className="dangerBadge">Draft</span>}</TableCell>
                    <TableCell align="right">
                      {update && <Tooltip title="Edit"><IconButton size="small" onClick={() => openEdit(row.id)}><EditIcon fontSize="small" /></IconButton></Tooltip>}
                      {remove && <Tooltip title="Delete"><IconButton size="small" color="error" onClick={() => setToDelete(row)}><DeleteIcon fontSize="small" /></IconButton></Tooltip>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Grid container justifyContent="space-between" alignItems="center" mt={2} mb={2} px={2}>
              <Pagination count={Math.max(1, Math.ceil(filtered.length / rowsPerPage))} page={page + 1} onChange={(_, value) => setPage(value - 1)} color="primary" shape="rounded" />
              <FormControl size="small" sx={{ width: 110 }}>
                <InputLabel>Page Size</InputLabel>
                <Select value={rowsPerPage} label="Page Size" onChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}>
                  <MenuItem value={5}>5</MenuItem><MenuItem value={10}>10</MenuItem><MenuItem value={25}>25</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </TableContainer>
        </Grid>
      </Grid>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="lg">
        <DialogTitle>{editingId ? "Edit article" : "Add article"}</DialogTitle>
        <DialogContent dividers>
          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
            <Tab label="Article" /><Tab label="Images" /><Tab label="SEO and metadata" />
          </Tabs>
          {tab === 0 && (
            <Stack spacing={2}>
              <Alert severity="info">Required: title, hero image, and one detail paragraph. Headings, tables, callouts, links, and FAQ are optional.</Alert>
              <TextField label="Title" required value={form.title} onChange={(e) => setField("title", e.target.value)} fullWidth helperText="Required. This is the article name and H1." />
              <TextField label="Excerpt" value={form.excerpt} onChange={(e) => setField("excerpt", e.target.value)} multiline minRows={2} fullWidth />
              <TextField label="Author" value={form.author} onChange={(e) => setField("author", e.target.value)} fullWidth />
              <TextField label="Expert reviewer" value={form.reviewer} onChange={(e) => setField("reviewer", e.target.value)} fullWidth helperText="Optional. Hidden until you show the credit." />
              <FormControlLabel control={<Switch checked={form.showReviewer} onChange={(e) => setField("showReviewer", e.target.checked)} />} label="Show reviewer credit" />
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Button size="small" variant="outlined" onClick={() => addBlock("h2")}>H2</Button>
                <Button size="small" variant="outlined" onClick={() => addBlock("h3")}>H3</Button>
                <Button size="small" variant="outlined" onClick={() => addBlock("p")}>Detail</Button>
                <Button size="small" variant="outlined" onClick={() => addBlock("table")}>Table</Button>
                <Button size="small" variant="outlined" onClick={() => addBlock("callout")}>Callout</Button>
              </Stack>
              {form.blocks.map((block, index) => (
                <Paper key={index} variant="outlined" sx={{ p: 1.5 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="caption">{block.type === "p" ? "DETAIL" : block.type.toUpperCase()}</Typography>
                    <Button size="small" color="error" onClick={() => removeBlock(index)}>Remove</Button>
                  </Stack>
                  {(block.type === "h2" || block.type === "h3" || block.type === "p") && (
                    <TextField
                      fullWidth required={block.type === "p"}
                      multiline={block.type === "p"} minRows={block.type === "p" ? 3 : 1}
                      label={block.type === "p" ? "Detail" : "Heading"}
                      value={block.text || ""}
                      onChange={(e) => updateBlock(index, { text: e.target.value })}
                      sx={{ mt: 1 }}
                    />
                  )}
                  {block.type === "p" && (
                    <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                      <Button size="small" onClick={() => insertLink(index, true)}>Internal link</Button>
                      <Button size="small" onClick={() => insertLink(index, false)}>External link</Button>
                    </Stack>
                  )}
                  {block.type === "callout" && (
                    <Stack spacing={1} sx={{ mt: 1 }}>
                      <TextField label="Callout title" value={block.title || ""} onChange={(e) => updateBlock(index, { title: e.target.value })} fullWidth />
                      <TextField label="Callout text" value={block.text || ""} onChange={(e) => updateBlock(index, { text: e.target.value })} multiline minRows={2} fullWidth />
                    </Stack>
                  )}
                  {block.type === "table" && (
                    <Stack spacing={1} sx={{ mt: 1 }}>
                      <TextField label="Table caption" value={block.title || ""} onChange={(e) => updateBlock(index, { title: e.target.value })} fullWidth />
                      <TextField label="Header cells, separated by |" value={(block.headers || []).join(" | ")} onChange={(e) => updateBlock(index, { headers: e.target.value.split("|").map((cell) => cell.trim()) })} fullWidth />
                      {(block.rows || []).map((row, rowIndex) => (
                        <TextField key={rowIndex} label={`Row ${rowIndex + 1}`} value={row.join(" | ")} fullWidth onChange={(e) => {
                          const rows = (block.rows || []).map((item, i) => (i === rowIndex ? e.target.value.split("|").map((cell) => cell.trim()) : item));
                          updateBlock(index, { rows });
                        }} />
                      ))}
                      <Button size="small" onClick={() => updateBlock(index, { rows: [...(block.rows || []), (block.headers || ["", ""]).map(() => "")] })}>Add row</Button>
                    </Stack>
                  )}
                </Paper>
              ))}
              <Typography variant="subtitle2">Frequently asked questions</Typography>
              {form.faqs.map((faq, index) => (
                <Paper key={index} variant="outlined" sx={{ p: 1.5 }}>
                  <TextField label={`Question ${index + 1}`} value={faq.question} fullWidth sx={{ mb: 1 }} onChange={(e) => setField("faqs", form.faqs.map((item, i) => (i === index ? { ...item, question: e.target.value } : item)))} />
                  <TextField label="Answer" value={faq.answer} fullWidth multiline minRows={2} onChange={(e) => setField("faqs", form.faqs.map((item, i) => (i === index ? { ...item, answer: e.target.value } : item)))} />
                  <Button size="small" color="error" onClick={() => setField("faqs", form.faqs.filter((_, i) => i !== index))}>Remove question</Button>
                </Paper>
              ))}
              <Button size="small" variant="outlined" onClick={() => setField("faqs", [...form.faqs, { question: "", answer: "" }])}>Add question</Button>
              <FormControlLabel control={<Switch checked={form.enableFaqSchema} onChange={(e) => setField("enableFaqSchema", e.target.checked)} />} label="FAQ structured data (off by default)" />
              <TextField label="Call to action" value={form.ctaText} onChange={(e) => setField("ctaText", e.target.value)} fullWidth />
              <TextField label="Call to action link" value={form.ctaHref} onChange={(e) => setField("ctaHref", e.target.value)} fullWidth helperText="Optional. Shown at the end of the article." />
              <FormControlLabel control={<Switch checked={form.isPublished} onChange={(e) => setField("isPublished", e.target.checked)} />} label="Published" />
              <TextField label="Display order" type="number" value={form.displayOrder} onChange={(e) => setField("displayOrder", e.target.value)} sx={{ maxWidth: 180 }} />
            </Stack>
          )}
          {tab === 1 && (
            <Stack spacing={2}>
              {form.images.map((img) => (
                <Paper key={img.slot} variant="outlined" sx={{ p: 1.5 }}>
                  <Typography variant="subtitle2">{img.slot === 1 ? `${img.label} (required)` : img.label}</Typography>
                  {img.url ? <Box component="img" src={img.url} alt={img.alt || img.label} sx={{ mt: 1, maxHeight: 140, borderRadius: 1 }} /> : null}
                  <Button component="label" startIcon={<CloudUploadIcon />} sx={{ mt: 1 }}>Upload<input hidden type="file" accept="image/*" onChange={(e) => uploadSlot(img.slot, e.target.files?.[0])} /></Button>
                  <TextField label="Alt text" value={img.alt} fullWidth sx={{ mt: 1 }} onChange={(e) => setForm((prev) => ({ ...prev, images: prev.images.map((item) => item.slot === img.slot ? { ...item, alt: e.target.value } : item) }))} />
                  {img.url ? <Button size="small" color="error" onClick={() => setForm((prev) => ({ ...prev, images: prev.images.map((item) => item.slot === img.slot ? { ...item, url: "" } : item) }))}>Remove image</Button> : null}
                </Paper>
              ))}
            </Stack>
          )}
          {tab === 2 && (
            <Grid container spacing={2}>
              <Grid item xs={12}><TextField label="SEO title" value={form.seoTitle} onChange={(e) => setField("seoTitle", e.target.value)} fullWidth /></Grid>
              <Grid item xs={12}><TextField label="Meta description" value={form.metaDescription} onChange={(e) => setField("metaDescription", e.target.value)} multiline minRows={2} fullWidth /></Grid>
              <Grid item xs={12} md={6}><TextField label="Slug" value={form.slug} onChange={(e) => setField("slug", e.target.value)} fullWidth helperText="Leave blank to build it from the title." /></Grid>
              <Grid item xs={12} md={6}><TextField label="Canonical URL" value={form.canonicalUrl || ""} onChange={(e) => setField("canonicalUrl", e.target.value)} fullWidth /></Grid>
              <Grid item xs={12} md={6}>
                <TextField select label="Robots" value={form.robots} onChange={(e) => setField("robots", e.target.value)} fullWidth>
                  <MenuItem value="index">Index</MenuItem><MenuItem value="noindex">No index</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField select label="Twitter card" value={form.twitterCard} onChange={(e) => setField("twitterCard", e.target.value)} fullWidth>
                  <MenuItem value="summary_large_image">Summary large image</MenuItem><MenuItem value="summary">Summary</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12}><TextField label="Open Graph title" value={form.ogTitle} onChange={(e) => setField("ogTitle", e.target.value)} fullWidth /></Grid>
              <Grid item xs={12}><TextField label="Open Graph description" value={form.ogDescription} onChange={(e) => setField("ogDescription", e.target.value)} multiline minRows={2} fullWidth /></Grid>
              <Grid item xs={12} md={6}><TextField label="Primary keyword" value={form.primaryKeyword} onChange={(e) => setField("primaryKeyword", e.target.value)} fullWidth /></Grid>
              <Grid item xs={12} md={6}><TextField label="Secondary topics" value={form.secondaryTopics} onChange={(e) => setField("secondaryTopics", e.target.value)} fullWidth helperText="Comma-separated." /></Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(toDelete)} onClose={() => setToDelete(null)}>
        <DialogTitle>Delete article</DialogTitle>
        <DialogContent>Delete “{toDelete?.title}”?</DialogContent>
        <DialogActions>
          <Button onClick={() => setToDelete(null)}>Cancel</Button>
          <Button color="error" onClick={async () => {
            try {
              const response = await fetch(`${BASE_URL}/TravelBlogs/DeleteBlog?id=${toDelete.id}`, { method: "POST", headers: authJson() });
              const { data, error } = await readApi(response, "Could not delete the article");
              if (error) toast.error(error);
              else { toast.success("Article deleted."); setToDelete(null); load(); }
            } catch (err) {
              toast.error(err?.message ? `Could not delete the article. ${err.message}` : "Could not delete the article.");
            }
          }}>Delete</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
