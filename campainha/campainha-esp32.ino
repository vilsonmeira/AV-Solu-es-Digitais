// Campainha Inteligente AV - ESP32
// Botao entre GPIO 13 e GND. Alimentacao: fonte USB 5V (nunca 127V direto!)
#include <WiFi.h>
#include <HTTPClient.h>
const char* WIFI_NOME  = "NOME_DO_SEU_WIFI_2G";
const char* WIFI_SENHA = "SENHA_DO_WIFI";
const char* TOPICO     = "COLE_AQUI_O_CODIGO_DA_PAGINA";
const int PINO_BOTAO = 13;
bool apertadoAntes = false;
void tocar() {
  HTTPClient http;
  http.begin(String("https://ntfy.sh/") + TOPICO);
  http.addHeader("Title", "Campainha AV");
  http.POST("Alguem esta na porta!");
  http.end();
}
void setup() {
  pinMode(PINO_BOTAO, INPUT_PULLUP);
  WiFi.begin(WIFI_NOME, WIFI_SENHA);
  while (WiFi.status() != WL_CONNECTED) delay(300);
}
void loop() {
  bool apertado = digitalRead(PINO_BOTAO) == LOW;
  if (apertado && !apertadoAntes) { tocar(); delay(1500); }
  apertadoAntes = apertado;
  delay(50);
}
