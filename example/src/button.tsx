import { useAmsa } from "@useamsa/react-native";
import { useEffect, useState } from "react";
import { TouchableOpacity, StyleSheet, Text } from "react-native";

export const AmsaButton = () => {
    const amsa = useAmsa();
    const [data, setData] = useState("")

    useEffect(() => {
        const check = async () => {
            const res = await amsa.getAvailability();
            console.log(res);

            setData(`A: ${res.isAvailable ? "Available" : "Unavailable"} | W: ${res.waitTimeInSeconds}`);
        }

        check();
    }, []);

    return (
        <TouchableOpacity style={styles.button} onPress={() => amsa.openCall({ queueId: 2 })}>
            <Text style={{ color: "white" }}>{data}</Text>
        </TouchableOpacity>
    )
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