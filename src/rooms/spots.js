// Where walls are flat and bare enough to hide something: [x, z, direction to the wall, kind]. x, z lie on the wall. Found with test/rooms-spots.cjs, chosen by eye.
// kind: crack, painting, bookcase. A map that is not here gets a bathing cabin somewhere along its edge.
const E = Math.PI / 2, W = -E, S = 0, N = Math.PI;
export const SPOTS = {
  lounge: [[17.91, -13.47, E, 'painting'], [17.91, -7, E, 'crack'], [-7.1, 17.91, S, 'bookcase'], [7.45, 17.91, S, 'painting'], [-14.8, -17.91, N, 'crack']],
  vault: [[17.84, -13.05, E, 'painting'], [17.84, 12.35, E, 'crack'], [-17.84, 12.4, W, 'bookcase'], [7.8, 17.84, S, 'crack'], [13.1, 17.84, S, 'painting']],
  hotel: [[-29.89, .5, W, 'bookcase'], [-.4, -19.5, E, 'painting'], [-.4, -6.6, E, 'crack'], [.39, -.7, W, 'painting'], [28.1, 2.61, S, 'bookcase'], [.39, 9.5, W, 'crack'], [.39, 5.2, W, 'painting']],
  showboat: [[-23.9, -21.92, N, 'painting'], [-6.75, -21.92, N, 'crack'], [27.2, -21.86, N, 'crack']],
  express: [[-27, 10.91, S, 'painting'], [24.61, -9.5, E, 'crack'], [24.61, 8, E, 'bookcase'], [.39, -6, W, 'painting'], [.39, 9, W, 'crack']],
  deepend: [[-26.5, .41, N, 'crack'], [-30.5, -.41, S, 'painting'], [5, -.41, S, 'crack'], [.44, 17.5, W, 'bookcase']],
  midway: [[-35.81, 4.5, W, 'painting'], [11.59, -8.5, E, 'painting'], [-11.59, -1, W, 'painting'], [39.81, 11, E, 'painting']],
  backhouse: [[-25.85, 21.88, S, 'bookcase'], [-29.38, -18.55, W, 'crack'], [-1.62, -20.5, E, 'painting'], [29.38, -3, E, 'crack'], [2, -21.88, N, 'painting'], [1.62, 19.8, W, 'crack'], [5, 21.88, S, 'painting']],
};
