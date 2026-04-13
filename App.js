import { StatusBar } from 'expo-status-bar';
import { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, TextInput, FlatList,
  TouchableOpacity, Image, ScrollView, Alert, ActivityIndicator
} from 'react-native';
import axios from 'axios';
import * as ImagePicker from 'expo-image-picker';

const API = 'http://192.168.101.73:3000/tareas';
const BASE_URL = 'http://192.168.101.73:3000';

export default function App() {
  const [tarea, setTarea] = useState('');
  const [lista, setLista] = useState([]);
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    cargarTareas();
  }, []);

  const cargarTareas = () => {
    axios.get(`${API}/listar`)
      .then(res => setLista(res.data))
      .catch(err => {console.error('Error completo:', err.response?.data || err.message);
  Alert.alert('Error', err.response?.data?.error || err.message);});
  };

  const agregarTarea = () => {
    if (tarea.trim() === '') return;
    axios.post(`${API}/registrar`, { texto: tarea, completada: false })
      .then(res => {
        setLista(prev => [res.data, ...prev]);
        setTarea('');
      })
      .catch(err => console.error(err));
  };

  const eliminarTarea = (id) => {
    axios.delete(`${API}/eliminar/${id}`)
      .then(() => setLista(prev => prev.filter(item => item.id !== id)))
      .catch(err => console.error(err));
  };

  const toggleTarea = (id) => {
    const item = lista.find(t => t.id === id);
    if (!item) return;
    const nuevoEstado = item.completada == 1 || item.completada === true ? 0 : 1;
    axios.put(`${API}/actualizar/${id}`, { texto: item.texto, completada: nuevoEstado })
      .then(() => {
        setLista(prev => prev.map(t =>
          t.id === id ? { ...t, completada: nuevoEstado } : t
        ));
      })
      .catch(err => console.error(err));
  };

  const [filtro, setFiltro] = useState('todos'); // 'todos' | 'pendiente' | 'completada'

  // ── Subir foto al backend ────────────────────────────────────────────────
  const subirFoto = async (tareaId, uri) => {
    const formData = new FormData();
    const filename = uri.split('/').pop();
    const ext = filename.split('.').pop();
    formData.append('foto', {
      uri,
      name: filename,
      type: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
    });

    try {
      const res = await axios.post(`${API}/foto/${tareaId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      // Actualizar fotos de esa tarea en el estado
      setLista(prev => prev.map(t =>
        t.id === tareaId
          ? { ...t, fotos: [...(t.fotos || []), res.data] }
          : t
      ));
    } catch (err) {
      console.error('Error al subir foto:', err);
      Alert.alert('Error', 'No se pudo subir la foto');
    }
  };

  // ── Tomar foto con cámara ────────────────────────────────────────────────
  const tomarFoto = async (tareaId) => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Se necesita acceso a la cámara');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!result.canceled) {
      await subirFoto(tareaId, result.assets[0].uri);
    }
  };

  // ── Seleccionar de galería ───────────────────────────────────────────────
  const seleccionarFoto = async (tareaId) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Se necesita acceso a la galería');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!result.canceled) {
      await subirFoto(tareaId, result.assets[0].uri);
    }
  };

  const agregarFoto = (tareaId) => {
  Alert.alert('Agregar foto', '¿De dónde deseas agregar la foto?', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Cámara', onPress: () => tomarFoto(tareaId) },
    { text: 'Galería', onPress: () => seleccionarFoto(tareaId) },
  ]);
};

  const eliminarFoto = (tareaId, fotoId) => {
    Alert.alert('Eliminar foto', '¿Estás seguro?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar', style: 'destructive',
        onPress: () => {
          axios.delete(`${API}/foto/${fotoId}`)
            .then(() => {
              setLista(prev => prev.map(t =>
                t.id === tareaId
                  ? { ...t, fotos: t.fotos.filter(f => f.id !== fotoId) }
                  : t
              ));
            })
            .catch(err => console.error(err));
        }
      }
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={styles.contenedorTarea}>
      {/* Cabecera tarea */}
      <View style={styles.tareaHeader}>
        <TouchableOpacity style={{ flex: 1 }} onPress={() => toggleTarea(item.id)}>
          <Text style={[styles.texto, (item.completada == 1 || item.completada === true) && styles.completada]}>
            {item.completada == 1 || item.completada === true ? '✅ ' : '⬜ '}{item.texto}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Fotos */}
      <View style={styles.fotosContainer}>
        {item.fotos && item.fotos.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.fotosScroll}>
            {item.fotos.map((foto) => (
              <View key={foto.id} style={styles.fotoItem}>
                <Image
                  source={{ uri: `${BASE_URL}${foto.url}` }}
                  style={styles.fotoThumbnail}
                />
                {/* Botones AL FRENTE de la foto */}
                <View style={styles.fotoOverlay}>
                  <TouchableOpacity
                    style={styles.botonOverlay}
                    onPress={() => eliminarFoto(item.id, foto.id)}>
                    <Text style={styles.textoOverlay}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </ScrollView>
        )}

        <View style={styles.botonesAccion}>
          <TouchableOpacity style={styles.botonAgregarFoto} onPress={() => agregarFoto(item.id)}>
            <Text style={styles.textoBotonFoto}>📎 Agregar foto</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.botonEliminarTarea} onPress={() => eliminarTarea(item.id)}>
            <Text style={styles.textoEliminarTarea}>🗑️ Eliminar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const listaFiltrada = lista.filter(item => {
    if (filtro === 'pendiente') return !item.completada;
    if (filtro === 'completada') return item.completada == 1 || item.completada === true;
    return true;
  });

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>📋 Lista de Tareas</Text>

      <TextInput
        style={styles.input}
        placeholder="Escriba una tarea"
        value={tarea}
        onChangeText={setTarea}
      />

      <TouchableOpacity style={styles.boton} onPress={agregarTarea}>
        <Text style={styles.textboton}>+ Agregar</Text>
      </TouchableOpacity>

      {/* ── Filtros ── */}
      <View style={styles.filtrosContainer}>
        {['todos', 'pendiente', 'completada'].map(op => (
          <TouchableOpacity
            key={op}
            style={[styles.filtroBton, filtro === op && styles.filtroActivo]}
            onPress={() => setFiltro(op)}>
            <Text style={[styles.filtroTexto, filtro === op && styles.filtroTextoActivo]}>
              {op === 'todos' ? '📋 Todos' : op === 'pendiente' ? '⏳ Por completar' : '✅ Completados'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Contador */}
      <Text style={styles.contador}>
        {listaFiltrada.length} tarea{listaFiltrada.length !== 1 ? 's' : ''}
      </Text>

      <FlatList
        data={listaFiltrada}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        style={{ marginTop: 15 }}
      />

      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  // ── Contenedor general ──────────────────────────────────────────
  container: {
    flex: 1,
    padding: 20,
    marginTop: 40,
    backgroundColor: '#fdf4f7',
  },

  // ── Título ──────────────────────────────────────────────────────
  titulo: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
    color: '#c06080',
  },

  // ── Input ───────────────────────────────────────────────────────
  input: {
    borderWidth: 1.5,
    borderColor: '#f4a7c0',
    padding: 12,
    borderRadius: 20,
    marginBottom: 10,
    backgroundColor: '#fff',
    color: '#6b3050',
  },

  // ── Botón agregar ────────────────────────────────────────────────
  boton: {
    backgroundColor: '#f9a8c9',
    padding: 12,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 4,
  },
  textboton: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },

  // ── Tarjeta de tarea ─────────────────────────────────────────────
  contenedorTarea: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: '#f4c6d8',
    elevation: 1,
  },
  tareaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  texto: {
    fontSize: 15,
    color: '#7a3055',
  },
  completada: {
    textDecorationLine: 'line-through',
    color: '#c9a0c8',
  },
  eliminar: {
    fontSize: 18,
    color: '#e89ab0',
    paddingLeft: 10,
  },

  // ── Fotos ────────────────────────────────────────────────────────
  fotosContainer: {
    marginTop: 4,
  },
  fotosScroll: {
    marginBottom: 8,
  },
  fotoItem: {
    marginRight: 8,
    position: 'relative',
    width: 80,
    height: 80,
  },
  fotoThumbnail: {
    width: 80,
    height: 80,
    borderRadius: 12,
  },
  fotoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 12,
    backgroundColor: 'rgba(240,150,180,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  botonOverlay: {
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: 6,
    padding: 4,
  },
  textoOverlay: {
    fontSize: 18,
  },

  // ── Filtros ───────────────────────────────────────────────────────
  filtrosContainer: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 14,
    marginBottom: 4,
  },
  filtroBton: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#fde8f0',
    alignItems: 'center',
  },
  filtroActivo: {
    backgroundColor: '#e8b4d0',
  },
  filtroTexto: {
    fontSize: 11,
    fontWeight: '600',
    color: '#b06080',
  },
  filtroTextoActivo: {
    color: '#6b3050',
  },

  // ── Contador ──────────────────────────────────────────────────────
  contador: {
    fontSize: 12,
    color: '#c490a8',
    marginTop: 6,
    marginBottom: 2,
    textAlign: 'right',
  },

  // ── Botones acción ────────────────────────────────────────────────
  botonesAccion: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  botonAgregarFoto: {
    flex: 1,
    backgroundColor: '#fde8f0',
    padding: 8,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f4a7c0',
  },
  botonEliminarTarea: {
    flex: 1,
    backgroundColor: '#fff0f5',
    padding: 8,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#f4c6d8',
  },
  textoBotonFoto: {
    color: '#c06080',
    fontSize: 13,
    fontWeight: '600',
  },
  textoEliminarTarea: {
    color: '#d06090',
    fontSize: 13,
    fontWeight: '600',
  },
});