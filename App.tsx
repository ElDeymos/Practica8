import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useMemo, useState } from "react";
import {
    Alert,
    FlatList,
    Image,
    KeyboardAvoidingView,
    LayoutAnimation,
    Platform,
    Pressable,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    UIManager,
    View,
} from "react-native";

type Pokemon = {
  id: string;
  nombre: string;
  tipo: string;
  imagen: string;
  atrapado: boolean;
};

const STORAGE_KEY = "@pokedex_lista";

// Colores por tipo (agrega/ajusta a gusto)
const TYPE_COLORS: Record<string, string> = {
  Normal: "#A8A878",
  Fuego: "#F08030",
  Agua: "#6890F0",
  Planta: "#78C850",
  Eléctrico: "#F8D030",
  Hielo: "#98D8D8",
  Lucha: "#C03028",
  Veneno: "#A040A0",
  Tierra: "#E0C068",
  Volador: "#A890F0",
  Psíquico: "#F85888",
  Bicho: "#A8B820",
  Roca: "#B8A038",
  Fantasma: "#705898",
  Dragón: "#7038F8",
  Siniestro: "#705848",
  Acero: "#B8B8D0",
  Hada: "#EE99AC",
};

const TIPO_SUGERIDOS = Object.keys(TYPE_COLORS);

// Android requiere esto para animaciones de Layout
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

function tituloize(v: string) {
  const t = v.trim();
  if (!t) return "";
  return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
}

function isValidUrl(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export default function App() {
  const [nombre, setNombre] = useState("");
  const [tipo, setTipo] = useState("");
  const [imagen, setImagen] = useState("");
  const [pokedex, setPokedex] = useState<Pokemon[]>([]);
  const [errores, setErrores] = useState<{ nombre?: string; tipo?: string; imagen?: string }>({});

  // Cargar y guardar en AsyncStorage
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Pokemon[];
          setPokedex(parsed);
        }
      } catch {
        // Ignorar errores de lectura
      }
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(pokedex)).catch(() => {});
  }, [pokedex]);

  const totalRegistrados = pokedex.length;
  const totalAtrapados = useMemo(
    () => pokedex.filter((p) => p.atrapado).length,
    [pokedex]
  );
  const progreso = totalRegistrados === 0 ? 0 : totalAtrapados / totalRegistrados;

  const validar = () => {
    const e: typeof errores = {};
    if (!nombre.trim()) e.nombre = "El nombre es requerido.";
    if (!tipo.trim()) e.tipo = "El tipo es requerido.";
    if (!imagen.trim()) e.imagen = "La URL de imagen es requerida.";
    else if (!isValidUrl(imagen)) e.imagen = "Ingresa una URL válida (http/https).";
    setErrores(e);
    return Object.keys(e).length === 0;
  };

  const limpiarFormulario = () => {
    setNombre("");
    setTipo("");
    setImagen("");
    setErrores({});
  };

  const agregarPokemon = () => {
    if (!validar()) return;
    const nuevo: Pokemon = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      nombre: tituloize(nombre),
      tipo: tituloize(tipo),
      imagen: imagen.trim(),
      atrapado: false,
    };
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setPokedex((prev) => [nuevo, ...prev]);
    limpiarFormulario();
  };

  const alternarAtrapado = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setPokedex((prev) =>
      prev.map((p) => (p.id === id ? { ...p, atrapado: !p.atrapado } : p))
    );
  };

  const eliminarPokemon = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setPokedex((prev) => prev.filter((p) => p.id !== id));
  };

  const colorDeTipo = (t: string) => TYPE_COLORS[tituloize(t)] ?? "#DDD";

  const puedeAgregar =
    nombre.trim().length > 0 && tipo.trim().length > 0 && isValidUrl(imagen);

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.titulo}>Pokédex Básica</Text>
          <View style={styles.statsRow}>
            <Stat label="Registrados" value={totalRegistrados} />
            <Stat label="Atrapados" value={totalAtrapados} />
          </View>

          {/* Barra de progreso */}
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progreso * 100}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {Math.round(progreso * 100)}% atrapados
          </Text>
        </View>

        {/* Formulario */}
        <View style={styles.form}>
          <TextInput
            placeholder="Nombre del Pokémon (Ej: Pikachu)"
            style={[styles.input, errores.nombre && styles.inputError]}
            value={nombre}
            onChangeText={(t) => setNombre(t)}
            returnKeyType="next"
          />
          {errores.nombre ? <Text style={styles.error}>{errores.nombre}</Text> : null}

          <View style={{ gap: 8 }}>
            <TextInput
              placeholder="Tipo del Pokémon (Ej: Eléctrico)"
              style={[styles.input, errores.tipo && styles.inputError]}
              value={tipo}
              onChangeText={(t) => setTipo(t)}
              returnKeyType="next"
            />
            {/* Chips de tipos sugeridos */}
            <View style={styles.chipsWrap}>
              {TIPO_SUGERIDOS.slice(0, 8).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setTipo(t)}
                  style={({ pressed }) => [
                    styles.chip,
                    { backgroundColor: colorDeTipo(t), opacity: pressed ? 0.8 : 1 },
                  ]}
                >
                  <Text style={styles.chipText}>{t}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          {errores.tipo ? <Text style={styles.error}>{errores.tipo}</Text> : null}

          <TextInput
            placeholder="URL de imagen (https://...)"
            style={[styles.input, errores.imagen && styles.inputError]}
            value={imagen}
            onChangeText={(t) => setImagen(t)}
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
          />
          {errores.imagen ? <Text style={styles.error}>{errores.imagen}</Text> : null}

          {/* Vista previa simple */}
          {isValidUrl(imagen) ? (
            <View style={styles.previewRow}>
              <Image
                source={{ uri: imagen }}
                style={styles.previewImg}
                onError={() => Alert.alert("Imagen", "No se pudo cargar la imagen.")}
              />
              <Text style={styles.previewLabel}>Vista previa</Text>
            </View>
          ) : null}

          <Pressable
            onPress={agregarPokemon}
            disabled={!puedeAgregar}
            style={({ pressed }) => [
              styles.btn,
              !puedeAgregar && { opacity: 0.5 },
              pressed && { transform: [{ scale: 0.98 }] },
            ]}
          >
            <Text style={styles.btnText}>Agregar Pokémon</Text>
          </Pressable>
        </View>

        {/* Lista */}
        <FlatList
          data={pokedex}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
          ListEmptyComponent={
            <Text style={styles.empty}>No hay Pokémon aún. ¡Registra el primero!</Text>
          }
          renderItem={({ item }) => (
            <View
              style={[
                styles.card,
                item.atrapado && { opacity: 0.8 },
                { borderLeftColor: colorDeTipo(item.tipo) },
              ]}
            >
              <Image
                source={{ uri: item.imagen }}
                style={styles.cardImg}
                resizeMode="contain"
              />
              <View style={{ flex: 1 }}>
                <View style={styles.cardHeader}>
                  <Text
                    style={[
                      styles.cardName,
                      item.atrapado && { textDecorationLine: "line-through", color: "#2e7d32" },
                    ]}
                    numberOfLines={1}
                  >
                    {item.nombre}
                  </Text>
                  <View
                    style={[
                      styles.typePill,
                      { backgroundColor: colorDeTipo(item.tipo) },
                    ]}
                  >
                    <Text style={styles.typePillText}>{tituloize(item.tipo)}</Text>
                  </View>
                </View>

                <View style={styles.cardActions}>
                  <Pressable
                    onPress={() => alternarAtrapado(item.id)}
                    style={({ pressed }) => [
                      styles.smallBtn,
                      item.atrapado ? styles.smallBtnCaptured : styles.smallBtnCatch,
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Text style={styles.smallBtnText}>
                      {item.atrapado ? "✔️ Atrapado" : "🎯 Atrapar"}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() =>
                      Alert.alert(
                        "Eliminar",
                        `¿Eliminar a ${item.nombre}?`,
                        [
                          { text: "Cancelar", style: "cancel" },
                          { text: "Eliminar", style: "destructive", onPress: () => eliminarPokemon(item.id) },
                        ],
                        { cancelable: true }
                      )
                    }
                    style={({ pressed }) => [styles.smallBtn, styles.smallBtnDelete, pressed && { opacity: 0.8 }]}
                  >
                    <Text style={styles.smallBtnText}>🗑️ Eliminar</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          )}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#0f172a" }, // slate-900
  header: { padding: 16, paddingTop: 20, gap: 10 },
  titulo: {
    fontSize: 24,
    fontWeight: "800",
    color: "#e2e8f0", // slate-200
    textAlign: "center",
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    justifyContent: "center",
  },
  statBox: {
    backgroundColor: "#111827", // gray-900
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#334155", // slate-600
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    minWidth: 120,
    alignItems: "center",
  },
  statValue: { color: "#f1f5f9", fontSize: 20, fontWeight: "700" },
  statLabel: { color: "#94a3b8", fontSize: 12 },
  progressTrack: {
    height: 10,
    backgroundColor: "#1f2937", // gray-800
    borderRadius: 999,
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: "#22c55e" }, // green-500
  progressText: { color: "#9ca3af", marginTop: 6, textAlign: "right" },

  form: {
    backgroundColor: "#0b1220",
    margin: 16,
    marginTop: 8,
    padding: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#334155",
    gap: 8,
  },
  input: {
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#374151",
    color: "#e5e7eb",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputError: { borderColor: "#ef4444" },
  error: { color: "#f87171", fontSize: 12, marginTop: -2 },

  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(0,0,0,0.1)",
  },
  chipText: { fontSize: 12, fontWeight: "700", color: "#111827" },

  previewRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 6 },
  previewImg: { width: 48, height: 48, borderRadius: 8, backgroundColor: "#0f172a" },
  previewLabel: { color: "#9ca3af" },

  btn: {
    marginTop: 6,
    backgroundColor: "#e11d48", // rose-600
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  btnText: { color: "white", fontWeight: "800", fontSize: 16 },

  empty: { textAlign: "center", color: "#94a3b8", marginTop: 24 },

  card: {
    flexDirection: "row",
    backgroundColor: "#0b1220",
    borderRadius: 16,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: "#1f2937",
    borderLeftWidth: 6,
    marginBottom: 12,
  },
  cardImg: { width: 72, height: 72, borderRadius: 12, backgroundColor: "#0f172a" },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  cardName: { color: "#e5e7eb", fontSize: 18, fontWeight: "800", flexShrink: 1 },
  typePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(0,0,0,0.15)",
  },
  typePillText: { fontSize: 12, fontWeight: "800", color: "#111827" },
  cardActions: { flexDirection: "row", gap: 10, marginTop: 6 },

  smallBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  smallBtnCatch: {
    backgroundColor: "#2563eb",
    borderColor: "#1d4ed8",
  },
  smallBtnCaptured: {
    backgroundColor: "#16a34a",
    borderColor: "#15803d",
  },
  smallBtnDelete: {
    backgroundColor: "#111827",
    borderColor: "#374151",
  },
  smallBtnText: { color: "#f8fafc", fontWeight: "700" },
});
