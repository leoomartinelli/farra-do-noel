# Aparência da janela do .dmg (lido pelo dmgbuild). O fundo tem 660x440 e a versão @2x entra sozinha.
format = 'UDZO'
files = ['saida/Farra do Noel.app']
symlinks = {'Aplicativos': '/Applications'}
icon = 'tools/exe/icone.icns'
background = 'tools/exe/fundo-dmg.png'
# 28 a mais que o fundo: a barra de título
window_rect = ((240, 180), (660, 468))
default_view = 'icon-view'
show_status_bar = show_tab_view = show_toolbar = show_pathbar = show_sidebar = False
icon_size = 118
text_size = 14
icon_locations = {'Farra do Noel.app': (165, 212), 'Aplicativos': (495, 212)}
