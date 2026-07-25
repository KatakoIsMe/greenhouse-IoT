#include <WiFi.h>
#include <PubSubClient.h>

#define SOIL_PIN 34
#define RELAY_PIN 2

const char* ssid = "Wokwi-GUEST";
const char* password = "";
const char* mqtt_server = "MQTT_SERVER";
const char* topic_soil = "/etc/TOPIC_SOIL";
const char* topic_pump = "/etc/TOPIC_PUMP";

WiFiClient espClient;
PubSubClient client(espClient);

unsigned long lastMsg = 0;

void setup_wifi() {
  delay(10);
  Serial.println();
  Serial.print("Connecting to ");
  Serial.println(ssid);
  WiFi.begin(ssid, password, 6);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi connected");
}

void callback(char* topic, byte* payload, unsigned int length) {
  String messageTemp;
  for (int i = 0; i < length; i++) {
    messageTemp += (char)payload[i];
  }
  
  Serial.print("Message arrived on topic: ");
  Serial.println(topic);
  Serial.print("Payload: ");
  Serial.println(messageTemp);

  if (String(topic) == topic_pump) {
    if (messageTemp == "ON") {
      digitalWrite(RELAY_PIN, HIGH);
      Serial.println("Pump is ON");
    } else if (messageTemp == "OFF") {
      digitalWrite(RELAY_PIN, LOW);
      Serial.println("Pump is OFF");
    }
  }
}

void reconnect() {
  while (!client.connected()) {
    Serial.print("Attempting MQTT connection...");
    String clientId = "Node2-Actuator-";
    clientId += String(random(0xffff), HEX);
    if (client.connect(clientId.c_str())) {
      Serial.println("connected");
      client.subscribe(topic_pump);
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" try again in 5 seconds");
      delay(5000);
    }
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, LOW);
  
  setup_wifi();
  client.setServer(mqtt_server, "ANY_PORT_GIVEN_BY_NGROK");
  client.setCallback(callback);
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  unsigned long now = millis();
  if (now - lastMsg > 5000) {
    lastMsg = now;

    int rawValue = analogRead(SOIL_PIN);
    int moisturePercent = map(rawValue, 0, 4095, 0, 100);

    String payload = "{";
    payload += "\"moisture\":" + String(moisturePercent);
    payload += "}";

    Serial.print("Publish message: ");
    Serial.println(payload);
    client.publish(topic_soil, payload.c_str());
  }
}
