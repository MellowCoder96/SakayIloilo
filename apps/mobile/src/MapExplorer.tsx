import { useMemo, useState } from "react";
import { Modal, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { networkDrawing, routeLabel } from "./data/map-data";
import { routes, type Route, type Stop } from "./data/transit";
import { RouteMap } from "./RouteMap";
import { Action, Choice, ui } from "./ui";

export function MapExplorer({ selectedFrom, selectedTo }: { selectedFrom: Stop | null; selectedTo: Stop | null }) {
  const [route, setRoute] = useState<Route | null>(routes[0]);
  const [direction, setDirection] = useState<number | null>(null);
  const [selecting, setSelecting] = useState(false);
  const drawing = useMemo(() => networkDrawing(route, direction), [route, direction]);

  function choose(next: Route | null) {
    setRoute(next);
    setDirection(null);
    setSelecting(false);
  }

  return <>
    <ScrollView contentContainerStyle={ui.stack}>
      <View style={ui.card}>
        <Text accessibilityRole="header" style={ui.heading}>Explore mapped routes</Text>
        <Action secondary
          label={route ? `${routeLabel(route)} · ${route.title}` : "All mapped routes"}
          onPress={() => setSelecting(true)} />
        {route && <View style={ui.wrap}>
          <Choice label="Both directions" selected={direction === null} onPress={() => setDirection(null)} />
          {route.trips.map(([name], index) => <Choice key={name} label={`Toward ${name}`}
            selected={direction === index} onPress={() => setDirection(index)} />)}
        </View>}
      </View>
      <RouteMap drawing={drawing} description={route && direction !== null ? route.trips[direction][0] : (route?.title ?? "All mapped routes")}
        selectedFrom={selectedFrom} selectedTo={selectedTo} />
    </ScrollView>
    {selecting && <Modal animationType="slide" onRequestClose={() => setSelecting(false)}>
      <SafeAreaView style={ui.page} accessibilityViewIsModal>
        <ScrollView contentContainerStyle={ui.stack}>
          <Text accessibilityRole="header" style={ui.title}>Choose a route</Text>
          <Choice label="All mapped routes" selected={route === null} onPress={() => choose(null)} />
          {routes.map((option) => <Choice key={option.id} label={`${routeLabel(option)} · ${option.title}`}
            selected={route?.id === option.id} onPress={() => choose(option)} />)}
          <Action secondary label="Cancel" onPress={() => setSelecting(false)} />
        </ScrollView>
      </SafeAreaView>
    </Modal>}
  </>;
}
