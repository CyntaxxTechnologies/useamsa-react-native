import { Text, View, StyleSheet } from 'react-native';
import { AmsaProvider } from '@useamsa/react-native';
import { AmsaButton } from './button';

export default function App() {

  return (
    <AmsaProvider publicKey='pk_1a2euhJmEKS1bod1OBtw8G2L0W4Hmh9l'>
      <View style={styles.container}>
        <Text>Result: Test</Text>

        <AmsaButton />
      </View>
    </AmsaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white'
  },
  button: {
    width: 100,
    height: 30,
    backgroundColor: 'black'
  }
});
