// La semaine modèle, essayée le 26/12/2026 : de 1 élan le lundi à 6 le dimanche, des Boopies plus petits à partir du jeudi.
// Elle n'est pas dans le jeu : elle sert de repère pour les niveaux du jour.
export const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
export const WEEK = [
  { coton: [100, 110], caramel: [260, 560], cushions: [[105, 330, 210, 36]], buttons: [[285, 200, 30]] },
  { coton: [90, 100], caramel: [90, 560], cushions: [[123, 230, 245, 34], [238, 410, 245, 34]] },
  { coton: [270, 90], caramel: [270, 570], cushions: [[235, 205, 250, 34], [125, 330, 250, 34], [235, 455, 250, 34]] },
  { size: .8, coton: [100, 710], caramel: [350, 710], cushions: [[225, 490, 34, 620], [395, 580, 110, 34], [280, 430, 110, 34], [400, 280, 100, 34], [50, 360, 100, 34], [170, 540, 110, 34]], velcro: [[225, 90, 90, 100]] },
  { size: .8, coton: [90, 85], caramel: [360, 730], cushions: [[163, 180, 325, 34], [288, 295, 325, 34], [163, 410, 325, 34], [288, 525, 325, 34], [163, 640, 325, 34]] },
  { size: 2 / 3, coton: [450, 90], caramel: [450, 880], cushions: [[345, 190, 390, 34], [195, 340, 390, 34], [345, 490, 390, 34], [195, 640, 390, 34], [345, 790, 390, 34]], buttons: [[65, 265, 28], [475, 565, 28]] },
  { size: 2 / 3, coton: [80, 90], caramel: [80, 880], cushions: [[200, 180, 400, 34], [340, 310, 400, 34], [200, 440, 400, 34], [340, 570, 400, 34], [200, 700, 400, 34], [350, 820, 380, 34]], velcro: [[480, 245, 100, 90], [60, 375, 100, 90], [480, 505, 100, 90], [60, 635, 100, 90]] }
];
