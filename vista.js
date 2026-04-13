import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity } from 'react-native';
import { FlatList } from 'react-native-web';

export default function App() {
  const [tarea, setTarea] = useState('');
  const [lista, setLista] = useState([]);

  const agregarTarea = () => {
    if (tarea.trim() === '') return;
    const nuevaTarea = {
      id: Date.now().toString(),
      texto: tarea,
      completada: false,
    };
    setLista([...lista, nuevaTarea]);
  }

  const eliminarTarea = (id) => {
    const nuevaLista = lista.filter(item => item.id !== id)
    setLista(nuevaLista);
  }
  const toggleTarea = (id) => {
    setLista(lista.map(item =>
      item.id === id ? { ...item, completada: !item.completada } : item
    ));
  };

  const renderItem = ({ item }) => (
    <View style={styles.contenedorLista}>
      <View style={styles.itemLeft}>
        <TouchableOpacity onPress={() => toggleTarea(item.id)}>
          <Text
            style={[styles.texto, item.completada && styles.completada]}
            numberOfLines={1}
            ellipsizeMode='tail'
          >
            {item.texto}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.itemRight}>
       

        <TouchableOpacity
          style={styles.eliminarBoton}
          onPress={() => eliminarTarea(item.id)}
        >
          <Text style={styles.eliminarTexto}>Eliminar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Lista de Tareas</Text>
      <TextInput style={styles.input} placeholder='Escribir una tarea' value={tarea} onChangeText={setTarea} />

      <TouchableOpacity style={styles.boton} onPress={agregarTarea}>
        <Text style={styles.textoBoton}>Agregar Tarea</Text>
      </TouchableOpacity>

      <FlatList
        data={lista}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
      />

      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    marginTop: 40,
    alignItems: 'center',
  },
  contenedorLista: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '80%',
    padding: 10,
    borderBottomWidth: 1,
    borderColor: '#ccc',
  },

  titulo: {
    fontSize: 24,
    marginBottom: 15,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    borderRadius: 10,
    width: '80%',
  },
  boton: {
    backgroundColor: '#35ce6b',
    fontFamily: 'Arial',
    padding: 10,
    borderRadius: 10,
    marginTop: 15,
    width: '80%',
    alignItems: 'center',
  },
  textoBoton: {
    color: '#fff',
  },
  texto: {
    fontSize: 16,
    flexShrink: 1,
  },
  completada: {
    textDecorationLine: 'line-through',
    color: '#888',
  },
  eliminarBoton: {
    backgroundColor: '#ff6161',
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginLeft: 8,
    borderRadius: 6,
  },
  eliminarTexto: {
    color: '#fff',
    fontWeight: '500',
  },

 


});