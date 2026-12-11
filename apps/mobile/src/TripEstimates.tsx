import { useMemo, useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import { estimateTrip } from "./data/trip-estimates";
import type { Ride } from "./data/transit";
import { palette, ui } from "./ui";

function Metric({ label, value }: { label: string; value: string }) {
  return <View style={styles.metric}>
    <Text style={ui.muted}>{label}</Text>
    <Text style={ui.heading}>{value}</Text>
  </View>;
}

export function TripEstimates({ rides }: { rides: Ride[] }) {
  const [discount, setDiscount] = useState(false);
  const estimate = useMemo(() => estimateTrip(rides, discount), [rides, discount]);
  const { traditionalFare, modernizedFare, unpricedRideCount } = estimate;
  const hasJeepneyFare = traditionalFare !== null && modernizedFare !== null;

  return <View style={styles.panel}>
    <Text accessibilityRole="header" style={ui.heading}>Fare and travel-time estimate</Text>
    <View style={ui.wrap}>
      <Metric label="Travel time" value={`${estimate.minMinutes}–${estimate.maxMinutes} min`} />
      <Metric label="Road distance" value={`~${estimate.distanceKm.toFixed(1)} km`} />
    </View>
    {hasJeepneyFare && <>
      <Text style={ui.label}>{unpricedRideCount ? "JEEPNEY PORTION PER PASSENGER" : "JEEPNEY FARE PER PASSENGER"}</Text>
      <View style={ui.wrap}>
        <Metric label="Traditional" value={`₱${traditionalFare.toFixed(2)}`} />
        <Metric label="Modernized" value={`₱${modernizedFare.toFixed(2)}`} />
      </View>
      <View style={ui.row}>
        <Text style={[ui.text, ui.fill]}>Apply 20% discount for students, seniors, and PWDs</Text>
        <Switch accessibilityLabel="Apply 20% jeepney fare discount" value={discount} onValueChange={setDiscount}
          trackColor={{ true: palette.green }} />
      </View>
    </>}
    {!!unpricedRideCount && <Text style={ui.muted}>Ask the dispatcher for the airport shuttle fare and wait time.</Text>}
    {rides.length > 1 && <Text style={ui.muted}>Each boarding is charged separately.</Text>}
    <Text style={ui.muted}>
      {hasJeepneyFare ? "Time includes a 5–15 min wait per jeepney boarding. " : ""}
      {estimate.hasApproximateDistance ? "Some road segments use approximate distances. " : ""}
      Estimates use mapped distances and typical speeds. Confirm the fare and allow extra time for traffic.
    </Text>
  </View>;
}

const styles = StyleSheet.create({
  panel: { backgroundColor: palette.soft, borderRadius: 16, padding: 12, gap: 9 },
  metric: { backgroundColor: palette.surface, borderRadius: 12, padding: 10, minWidth: 110, flex: 1, gap: 3 },
});
