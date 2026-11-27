import { useCallback, useEffect, useRef, useState } from "react";
import BASE_URL from "Base/api";
import { fetchRoomAmenityOptions } from "./fetchAmenities";

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem("token")}` };
}

/**
 * Loads villas/units and room-level amenities for a property.
 * Ignores stale responses when propertyId changes quickly.
 */
export function usePhysicalRoomLookups(propertyId, { preserveUnitId, includeAmenityIds } = {}) {
  const [units, setUnits] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [unitsStatus, setUnitsStatus] = useState("idle");
  const [amenitiesStatus, setAmenitiesStatus] = useState("idle");
  const unitsRequestRef = useRef(0);
  const amenitiesRequestRef = useRef(0);

  const pid = propertyId ? Number(propertyId) : 0;
  const amenityIdsKey = (includeAmenityIds || []).join(",");

  const loadUnits = useCallback(() => {
    if (!pid) {
      setUnits([]);
      setUnitsStatus("idle");
      return;
    }
    const req = ++unitsRequestRef.current;
    setUnitsStatus("loading");
    fetch(`${BASE_URL}/HotelReservationAccommodationUnit/GetAccommodationUnitsByProperty?propertyId=${pid}`, {
      headers: authHeaders(),
    })
      .then((r) => r.json())
      .then((d) => {
        if (req !== unitsRequestRef.current) return;
        if (!(d.statusCode === 200 || d.statusCode === "SUCCESS")) {
          setUnitsStatus("error");
          return;
        }
        const rows = d.result || d.Result || [];
        let list = rows.filter((u) => u.isActive !== false);
        const keepId = preserveUnitId ? Number(preserveUnitId) : 0;
        if (keepId > 0 && !list.some((u) => u.id === keepId)) {
          const inactive = rows.find((u) => u.id === keepId);
          if (inactive) list = [...list, inactive];
        }
        list.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || String(a.name).localeCompare(String(b.name)));
        setUnits(list);
        setUnitsStatus("success");
      })
      .catch(() => {
        if (req === unitsRequestRef.current) setUnitsStatus("error");
      });
  }, [pid, preserveUnitId]);

  const loadAmenities = useCallback(() => {
    const req = ++amenitiesRequestRef.current;
    setAmenitiesStatus("loading");
    fetchRoomAmenityOptions(includeAmenityIds)
      .then((list) => {
        if (req !== amenitiesRequestRef.current) return;
        setAmenities(list);
        setAmenitiesStatus("success");
      })
      .catch(() => {
        if (req === amenitiesRequestRef.current) setAmenitiesStatus("error");
      });
  }, [amenityIdsKey]); // eslint-disable-line react-hooks/exhaustive-deps -- preserve selections when ids change

  useEffect(() => {
    loadUnits();
  }, [loadUnits]);

  useEffect(() => {
    loadAmenities();
  }, [loadAmenities]);

  const unitBelongsToProperty = useCallback(
    (unitId) => {
      if (!unitId) return true;
      return units.some((u) => u.id === Number(unitId));
    },
    [units],
  );

  return {
    units,
    amenities,
    unitsStatus,
    amenitiesStatus,
    reloadUnits: loadUnits,
    reloadAmenities: loadAmenities,
    unitBelongsToProperty,
  };
}