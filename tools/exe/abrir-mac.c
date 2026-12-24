// Programa principal do .app: chama o Node que está ao lado com o jogo.
#include <limits.h>
#include <mach-o/dyld.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
int main(void) {
  char bruto[PATH_MAX], eu[PATH_MAX], node[PATH_MAX + 32], jogo[PATH_MAX + 64]; uint32_t n = sizeof bruto;
  if (_NSGetExecutablePath(bruto, &n) || !realpath(bruto, eu)) return 1;
  *strrchr(eu, '/') = 0;
  snprintf(node, sizeof node, "%s/node", eu); snprintf(jogo, sizeof jogo, "%s/../Resources/jogo.cjs", eu);
  execl(node, "Farra do Noel", jogo, (char *)0); perror("Farra do Noel"); return 1;
}
