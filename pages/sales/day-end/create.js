import React, { useState } from "react";
import { Grid, Typography } from "@mui/material";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Modal from "@mui/material/Modal";
import TextField from "@mui/material/TextField";
import { Field, Form, Formik } from "formik";
import BASE_URL from "Base/api";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { formatDate } from "@/components/utils/formatHelper";
import IsShiftAvailable from "@/components/utils/IsShiftAvailable";
import IsAppSettingEnabled from "@/components/utils/IsAppSettingEnabled";
import IsDayEndDone from "@/components/utils/IsDayEndDone";
import EditDayEnd from "./edit";

const style = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: { lg: 400, xs: 350 },
  maxHeight: "90vh",
  overflow: "auto",
  bgcolor: "background.paper",
  boxShadow: 24,
  p: 2,
};

export default function CreateDayEnd({ fetchItems }) {
  const today = new Date();
  const { refetch: refetchShiftAvailable } = IsShiftAvailable();
  const { refetch: refetchDayEndDone } = IsDayEndDone();
  const { data: isPOSShiftLinkToBackOffice } = IsAppSettingEnabled("IsPOSShiftLinkToBackOffice");
  const { data: isDayEndBankCashCountMatchRequired } = IsAppSettingEnabled(
    "IsDayEndBankCashCountMatchRequired"
  );
  const [open, setOpen] = React.useState(false);
  const [date, setDate] = useState(formatDate(today));
  const [dateError, setDateError] = useState("");
  const handleClose = () => {
    setOpen(false);
    setDateError("");
  };

  const handleOpen = async () => {
    if (isPOSShiftLinkToBackOffice) {

      const latestDayEndDone = await refetchDayEndDone();
      const latestShiftAvailable = await refetchShiftAvailable();

      if (latestDayEndDone) {
        toast.warning("Day end is already completed for today.");
        return;
      }
      if (latestShiftAvailable) {
        toast.warning("You must end the current shift to proceed.");
        return;
      } else {
        setOpen(true);
      }
    } else {
      setOpen(true);
    }
  };
  const parseCashCount = (value) => {
    const normalized = String(value ?? "").replace(/,/g, "").trim();
    if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
      return null;
    }
    return Number(normalized);
  };

  const handleSubmit = (values) => {
    const payload = {
      Remark: values.Remark,
      Date: values.Date,
    };

    if (isDayEndBankCashCountMatchRequired) {
      const hnbCashCount = parseCashCount(values.HnbCashCount);
      const safeCashCount = parseCashCount(values.SafeCashCount);
      if (hnbCashCount == null || safeCashCount == null) {
        toast.error("Enter the HNB and Safe cash counts with up to 2 decimal places.");
        return;
      }
      payload.HnbCashCount = hnbCashCount;
      payload.SafeCashCount = safeCashCount;
    }

    fetch(`${BASE_URL}/DayEnd/CreateDayEnd`, {
      method: "POST",
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.statusCode == 200) {
          toast.success(data.message);
          setOpen(false);
          fetchItems();
        } else {
          toast.error(data.message);
        }
      })
      .catch((error) => {
        toast.error(error.message || "");
      });
  };
  return (
    <>
      <Button variant="outlined" onClick={handleOpen}>
        + day end
      </Button>
      <Modal
        open={open}
        onClose={handleClose}
        aria-labelledby="modal-modal-title"
        aria-describedby="modal-modal-description"
      >
        <Box sx={style} className="bg-black">
          <Formik
            initialValues={{
              Remark: "",
              Date: date || "",
              HnbCashCount: "",
              SafeCashCount: "",
            }}
            onSubmit={handleSubmit}
          >
            {({ setFieldValue }) => (
              <Form>
                <Grid container>
                  <Grid item xs={12}>
                    <Typography
                      variant="h5"
                      sx={{
                        fontWeight: "500",
                        mb: "5px",
                      }}
                    >
                      Day End
                    </Typography>
                  </Grid>
                  <Grid item xs={12}>
                    <Typography
                      sx={{
                        fontWeight: "500",
                        mb: "5px",
                      }}
                    >
                      Date
                    </Typography>
                    <Field
                      as={TextField}
                      fullWidth
                      size="small"
                      value={date}
                      name="Date"
                      onChange={(e) => {
                        const selectedDate = new Date(e.target.value);
                        const todayDate = new Date();
                        todayDate.setHours(0, 0, 0, 0);
                        selectedDate.setHours(0, 0, 0, 0);
                        
                        // Allow today or earlier dates
                        if (selectedDate > todayDate) {
                          const yesterday = new Date(todayDate);
                          yesterday.setDate(yesterday.getDate() - 1);
                          setDateError(`Value must be ${formatDate(yesterday)} or earlier.`);
                        } else {
                          setDateError("");
                        }
                        setDate(e.target.value);
                        setFieldValue("Date", e.target.value);
                      }}
                      type="date"
                      error={!!dateError}
                      helperText={dateError}
                    />
                  </Grid>
                  {isDayEndBankCashCountMatchRequired ? (
                    <>
                      <Grid item xs={12} mt={2}>
                        <Typography
                          sx={{
                            fontWeight: "500",
                            fontSize: "14px",
                            mb: "5px",
                          }}
                        >
                          HNB Cash Count
                        </Typography>
                        <Field
                          as={TextField}
                          size="small"
                          fullWidth
                          name="HnbCashCount"
                          placeholder="0.00"
                          inputProps={{ inputMode: "decimal" }}
                        />
                      </Grid>
                      <Grid item xs={12} mt={2}>
                        <Typography
                          sx={{
                            fontWeight: "500",
                            fontSize: "14px",
                            mb: "5px",
                          }}
                        >
                          Safe Cash Count
                        </Typography>
                        <Field
                          as={TextField}
                          size="small"
                          fullWidth
                          name="SafeCashCount"
                          placeholder="0.00"
                          inputProps={{ inputMode: "decimal" }}
                        />
                        <Typography sx={{ fontSize: "12px", color: "text.secondary", mt: 1 }}>
                          Both amounts must match the HNB and Safe remaining balances.
                        </Typography>
                      </Grid>
                    </>
                  ) : null}
                  <Grid item xs={12} my={2}>
                    <Typography
                      sx={{
                        fontWeight: "500",
                        fontSize: "14px",
                        mb: "5px",
                      }}
                    >
                      Remark
                    </Typography>
                    <Field
                      as={TextField}
                      size="small"
                      fullWidth
                      name="Remark"
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <EditDayEnd date={date} />
                  </Grid>
                  <Grid
                    display="flex"
                    justifyContent="space-between"
                    item
                    xs={12}
                    my={1}
                  >
                    <Button
                      variant="contained"
                      size="small"
                      color="error"
                      onClick={handleClose}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" variant="contained" size="small">
                      Save
                    </Button>
                  </Grid>
                </Grid>
              </Form>
            )}
          </Formik>
        </Box>
      </Modal>
    </>
  );
}
