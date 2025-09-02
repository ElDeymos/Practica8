import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  LayoutAnimation,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  View,
} from "react-native";

/**
 * POKÉDEX BÁSICA – React Native (Expo) + TypeScript
 * - Fondo BLANCO y márgenes seguros (SafeAreaView)
 * - Formulario: nombre, tipo, URL imagen
 * - Lista de tarjetas con imagen, nombre, tipo y botón Atrapar
 * - Cambia estilo al atrapar (tachado/verde) y contador (registrados/atrapados)
 * - Persistencia con AsyncStorage
 * - Validaciones robustas + vista previa de imagen + manejo de errores de red
 * - Animaciones sutiles con LayoutAnimation
 */

// Habilitar animaciones en Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Tipado de la entidad Pokémon
export type Pokemon = {
  id: string;
  nombre: string;
  tipo: string;
  imagen: string;
  atrapado: boolean;
};

const STORAGE_KEY = "@pokedex_lista_v2";

// Paleta por tipo (puedes ampliar a gusto)
const TYPE_COLORS: Record<string, string> = {
  Normal: "#A8A878",
  Fuego: "#F08030",
  Agua: "#6890F0",
  Planta: "#78C850",
  "Eléctrico": "#F8D030",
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

const isValidHttpUrl = (url: string) => {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};

const normalizeTitle = (s: string) => {
  const t = s.trim();
  if (!t) return "";
  return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
};

export default function App() {
  // Form state
  const [nombre, setNombre] = useState("");
  const [tipo, setTipo] = useState("");
  const [imagen, setImagen] = useState("");
  // App state
  const [pokedex, setPokedex] = useState<Pokemon[]>([]);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<{ nombre?: string; tipo?: string; imagen?: string }>({});
  const [imgOk, setImgOk] = useState<boolean | null>(null);

  const imgUrlRef = useRef(imagen);
  imgUrlRef.current = imagen;

  // Load persisted data
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) setPokedex(JSON.parse(raw));
      } catch (e) {
        console.warn("No se pudo leer AsyncStorage", e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Persist on change
  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(pokedex)).catch(() => {});
  }, [pokedex]);

  const totalRegistrados = pokedex.length;
  const totalAtrapados = useMemo(() => pokedex.filter((p) => p.atrapado).length, [pokedex]);
  const progreso = totalRegistrados === 0 ? 0 : totalAtrapados / totalRegistrados;

  const validate = () => {
    const e: typeof errors = {};
    if (!nombre.trim()) e.nombre = "El nombre es requerido";
    if (!tipo.trim()) e.tipo = "El tipo es requerido";
    if (!imagen.trim()) e.imagen = "La URL es requerida";
    else if (!isValidHttpUrl(imagen)) e.imagen = "Debe ser una URL válida (http/https)";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const clearForm = () => {
    setNombre("");
    setTipo("");
    setImagen("");
    setImgOk(null);
    setErrors({});
  };

  const agregar = () => {
    if (!validate()) return;
    const nuevo: Pokemon = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      nombre: normalizeTitle(nombre),
      tipo: normalizeTitle(tipo),
      imagen: imagen.trim(),
      atrapado: false,
    };
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setPokedex((prev) => [nuevo, ...prev]);
    clearForm();
  };

  const toggleAtrapado = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setPokedex((prev) => prev.map((p) => (p.id === id ? { ...p, atrapado: !p.atrapado } : p)));
  };

  const eliminar = (id: string) => {
    Alert.alert(
      "Eliminar",
      "¿Seguro que deseas eliminar este Pokémon?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: () => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setPokedex((prev) => prev.filter((p) => p.id !== id));
          },
        },
      ]
    );
  };

  const colorDeTipo = (t: string) => TYPE_COLORS[normalizeTitle(t)] ?? "#E5E7EB"; // gris claro

  const canAdd = nombre.trim() && tipo.trim() && isValidHttpUrl(imagen);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeWhite}>
        <StatusBar barStyle="dark-content" />
        <View style={[styles.center, { flex: 1 }]}> 
          <ActivityIndicator size="large" />
          <Text style={{ marginTop: 12, color: "#374151" }}>Cargando Pokédex…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeWhite}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <FlatList
          data={pokedex}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <>
              {/* Header / Título */}
              <View style={styles.headerWrap}>
                <Text style={styles.title}>Pokédex Básica</Text>
                <View style={styles.statsRow}>
                  <Stat label="Registrados" value={totalRegistrados} />
                  <Stat label="Atrapados" value={totalAtrapados} />
                </View>
                <Progress value={progreso} />
              </View>

              {/* Formulario */}
              <View style={styles.form}>
                <Text style={styles.formTitle}>Registrar Pokémon</Text>

                <TextInput
                  placeholder="Nombre (Ej: Pikachu)"
                  value={nombre}
                  onChangeText={setNombre}
                  style={[styles.input, errors.nombre && styles.inputError]}
                  returnKeyType="next"
                  autoCapitalize="words"
                />
                {errors.nombre ? <Text style={styles.errText}>{errors.nombre}</Text> : null}

                <TextInput
                  placeholder="Tipo (Ej: Eléctrico)"
                  value={tipo}
                  onChangeText={setTipo}
                  style={[styles.input, errors.tipo && styles.inputError]}
                  returnKeyType="next"
                  autoCapitalize="sentences"
                />
                {errors.tipo ? <Text style={styles.errText}>{errors.tipo}</Text> : null}

                <View style={styles.chipsWrap}>
                  {TIPO_SUGERIDOS.slice(0, 8).map((t) => (
                    <Pressable key={t} onPress={() => setTipo(t)} style={({ pressed }) => [styles.chip, { backgroundColor: colorDeTipo(t), opacity: pressed ? 0.85 : 1 }] }>
                      <Text style={styles.chipText}>{t}</Text>
                    </Pressable>
                  ))}
                </View>

                <TextInput
                  placeholder="URL de imagen (https://...)"
                  value={imagen}
                  onChangeText={(v) => {
                    setImagen(v);
                    setImgOk(null);
                  }}
                  style={[styles.input, errors.imagen && styles.inputError]}
                  keyboardType="url"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="done"
                />
                {errors.imagen ? <Text style={styles.errText}>{errors.imagen}</Text> : null}

                {/* Vista previa de imagen */}
                {isValidHttpUrl(imagen) ? (
                  <View style={styles.previewRow}>
                    <Image
                      source={{ uri: imagen }}
                      style={styles.previewImg}
                      resizeMode="contain"
                      onLoad={() => setImgOk(true)}
                      onError={() => setImgOk(false)}
                    />
                    <Text style={styles.previewText}>
                      {imgOk === null ? "Vista previa" : imgOk ? "Imagen válida" : "No se pudo cargar"}
                    </Text>
                  </View>
                ) : null}

                <Pressable
                  onPress={agregar}
                  disabled={!canAdd}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    !canAdd && { opacity: 0.5 },
                    pressed && { transform: [{ scale: 0.98 }] },
                  ]}
                >
                  <Text style={styles.primaryBtnText}>+ Agregar Pokémon</Text>
                </Pressable>
              </View>

              <Text style={styles.sectionTitle}>Lista</Text>
            </>
          }
          renderItem={({ item }) => (
            <View style={[styles.card, { borderLeftColor: colorDeTipo(item.tipo) }]}>
              <Image source={{ uri: item.imagen }} style={styles.cardImg} resizeMode="contain" />
              <View style={{ flex: 1 }}>
                <View style={styles.cardHeader}>
                  <Text style={[styles.cardName, item.atrapado && styles.cardNameCaught]} numberOfLines={1}>
                    {item.nombre}
                  </Text>
                  <TypePill tipo={item.tipo} color={colorDeTipo(item.tipo)} />
                </View>

                <View style={styles.cardActions}>
                  <Pressable
                    onPress={() => toggleAtrapado(item.id)}
                    style={({ pressed }) => [styles.smallBtn, item.atrapado ? styles.smallBtnOk : styles.smallBtnCatch, pressed && { opacity: 0.9 }]}>
                    <Text style={styles.smallBtnText}>{item.atrapado ? "✔ Atrapado" : "🎯 Atrapar"}</Text>
                  </Pressable>

                  <Pressable onPress={() => eliminar(item.id)} style={({ pressed }) => [styles.smallBtn, styles.smallBtnGhost, pressed && { opacity: 0.9 }]}>
                    <Text style={[styles.smallBtnText, { color: "#ef4444" }]}>🗑 Eliminar</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.emptyText}>No hay Pokémon aún. ¡Registra el primero!</Text>}
          contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
        />

        {/* Footer contadores */}
        <View style={styles.footerBar}>
          <Text style={styles.footerText}>Registrados: {totalRegistrados}</Text>
          <Text style={styles.footerDot}>•</Text>
          <Text style={styles.footerText}>Atrapados: {totalAtrapados}</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// --- Componentes UI auxiliares ---

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Progress({ value }: { value: number }) {
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${Math.min(100, Math.max(0, Math.round(value * 100)))}%` }]} />
    </View>
  );
}

function TypePill({ tipo, color }: { tipo: string; color: string }) {
  return (
    <View style={[styles.typePill, { backgroundColor: color }]}> 
      <Text style={styles.typePillText}>{normalizeTitle(tipo)}</Text>
    </View>
  );
}

// --- Estilos ---
const styles = StyleSheet.create({
  safeWhite: { flex: 1, backgroundColor: "#FFFFFF" },
  center: { alignItems: "center", justifyContent: "center" },

  headerWrap: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, backgroundColor: "#FFFFFF" },
  title: { fontSize: 26, fontWeight: "800", color: "#111827", textAlign: "center", marginBottom: 8 },
  statsRow: { flexDirection: "row", justifyContent: "center", gap: 12 },
  statBox: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    minWidth: 120,
    alignItems: "center",
  },
  statValue: { color: "#111827", fontSize: 20, fontWeight: "800" },
  statLabel: { color: "#6B7280", fontSize: 12 },

  progressTrack: {
    height: 10,
    backgroundColor: "#E5E7EB",
    borderRadius: 999,
    overflow: "hidden",
    marginTop: 10,
  },
  progressFill: { height: "100%", backgroundColor: "#10B981" }, // verde

  form: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#F3F4F6",
    padding: 16,
    gap: 8,
  },
  formTitle: { fontSize: 16, fontWeight: "700", color: "#111827", marginBottom: 4 },
  input: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    color: "#111827",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
  },
  inputError: { borderColor: "#F87171" },
  errText: { color: "#DC2626", fontSize: 12, marginTop: -2 },

  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
  },
  chipText: { fontSize: 12, fontWeight: "800", color: "#111827" },

  previewRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 6 },
  previewImg: { width: 48, height: 48, borderRadius: 8, backgroundColor: "#F3F4F6" },
  previewText: { color: "#6B7280" },

  sectionTitle: { fontSize: 18, fontWeight: "700", color: "#111827", paddingHorizontal: 16, paddingTop: 12, paddingBottom: 6 },

  card: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderLeftWidth: 6,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardImg: { width: 72, height: 72, borderRadius: 12, backgroundColor: "#F9FAFB" },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  cardName: { color: "#111827", fontSize: 18, fontWeight: "800", flexShrink: 1 },
  cardNameCaught: { color: "#166534", textDecorationLine: "line-through" },
  typePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: "rgba(0,0,0,0.06)" },
  typePillText: { fontSize: 12, fontWeight: "800", color: "#111827" },
  cardActions: { flexDirection: "row", gap: 10, marginTop: 6 },

  smallBtn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: "#E5E7EB" },
  smallBtnCatch: { backgroundColor: "#2563EB", borderColor: "#1D4ED8" },
  smallBtnOk: { backgroundColor: "#16A34A", borderColor: "#15803D" },
  smallBtnGhost: { backgroundColor: "#FFFFFF" },
  smallBtnText: { color: "#FFFFFF", fontWeight: "700" },

  emptyText: { textAlign: "center", color: "#6B7280", marginTop: 24 },

  footerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
  },
  footerDot: { color: "#9CA3AF" },
  footerText: { color: "#111827", fontWeight: "700" },
});
