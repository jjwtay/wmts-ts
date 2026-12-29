/** Only boxes, in grids of the Tile Matrix Set standard 2.0. It reads no XML. */
export async function loadMorecantile() {
  const { xy_bounds: boundsOf } = await import("@developmentseed/morecantile");
  const boxOf = (matrix, x, y) => {
    const { lowerLeft, upperRight } = boundsOf(matrix, { x, y });
    return [...lowerLeft, ...upperRight];
  };
  return {
    tileBox(grid, id, column, row) {
      const { resolution, corner, tileSize, size } = grid.levels.find((one) => one.id === id);
      return boxOf(
        {
          id,
          cellSize: resolution,
          pointOfOrigin: corner,
          tileWidth: tileSize[0],
          tileHeight: tileSize[1],
          matrixWidth: size[0],
          matrixHeight: size[1],
        },
        column,
        row,
      );
    },
    tms: (more, column, row) =>
      boxOf(
        {
          id: "0",
          cellSize: 10,
          pointOfOrigin: [0, 0],
          tileWidth: 256,
          tileHeight: 256,
          matrixWidth: 4,
          matrixHeight: 4,
          ...more,
        },
        column,
        row,
      ),
  };
}
