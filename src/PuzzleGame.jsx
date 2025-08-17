import React, { useState, useRef, useEffect } from 'react';
import './PuzzleGame.css';

const PuzzleGame = () => {
  const [image, setImage] = useState(null);
  const [pieces, setPieces] = useState([]);
  const [boardSize, setBoardSize] = useState({ width: 0, height: 0 });
  const [difficulty, setDifficulty] = useState('medium');
  const [draggedPiece, setDraggedPiece] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [solved, setSolved] = useState(false);
  const [showCongrats, setShowCongrats] = useState(false);
  const boardRef = useRef(null);

  const getGridSize = () => {
    switch (difficulty) {
      case 'easy': return { rows: 3, cols: 3 };
      case 'hard': return { rows: 6, cols: 6 };
      default: return { rows: 4, cols: 4 };
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        setImage(img);
        initializePuzzle(img);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const initializePuzzle = (img) => {
    const { rows, cols } = getGridSize();
    const maxWidth = Math.min(window.innerWidth - 40, 400);
    const maxHeight = Math.min(window.innerHeight - 300, 300);

    let width = img.width;
    let height = img.height;
    if (width > maxWidth || height > maxHeight) {
      const ratio = Math.min(maxWidth / width, maxHeight / height);
      width *= ratio;
      height *= ratio;
    }

    setBoardSize({ width, height });

    const pieceWidth = width / cols;
    const pieceHeight = height / rows;
    const generatedPieces = [];

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const pieceId = row * cols + col;
        generatedPieces.push({
          id: pieceId,
          x: col * pieceWidth,
          y: row * pieceHeight,
          correctX: col * pieceWidth,
          correctY: row * pieceHeight,
          width: pieceWidth,
          height: pieceHeight,
          row,
          col,
          scale: 1,
          rotation: 0
        });
      }
    }
    setPieces(generatedPieces);
  };

  const scramblePieces = () => {
    if (pieces.length === 0) return;
    const { width, height } = boardSize;
    const scrambled = pieces.map(piece => {
      const maxX = width - piece.width;
      const maxY = height - piece.height;
      return {
        ...piece,
        x: Math.random() * maxX,
        y: Math.random() * maxY,
        rotation: Math.floor(Math.random() * 4) * 90,
        scale: 1
      };
    });
    setPieces(scrambled);
    setSolved(false);
  };

  const resetPuzzle = () => {
    const reset = pieces.map(piece => ({
      ...piece,
      x: piece.correctX,
      y: piece.correctY,
      rotation: 0,
      scale: 1
    }));
    setPieces(reset);
    setSolved(false);
  };

  const handleMouseDown = (pieceId, e) => {
    e.preventDefault();
    const piece = pieces.find(p => p.id === pieceId);
    if (!piece) return;
    const rect = boardRef.current.getBoundingClientRect();
    const offsetX = e.clientX - rect.left - piece.x;
    const offsetY = e.clientY - rect.top - piece.y;
    setDraggedPiece(piece);
    setDragOffset({ x: offsetX, y: offsetY });
  };

  const handleMouseMove = (e) => {
    if (!draggedPiece) return;
    const rect = boardRef.current.getBoundingClientRect();
    let newX = e.clientX - rect.left - dragOffset.x;
    let newY = e.clientY - rect.top - dragOffset.y;
    newX = Math.max(0, Math.min(newX, boardSize.width - draggedPiece.width));
    newY = Math.max(0, Math.min(newY, boardSize.height - draggedPiece.height));
    setPieces(prevPieces =>
      prevPieces.map(piece =>
        piece.id === draggedPiece.id ? { ...piece, x: newX, y: newY } : piece
      )
    );
  };

  const handleMouseUp = () => {
    if (!draggedPiece) return;
    const { x, y, correctX, correctY } = draggedPiece;
    const tolerance = 10;
    const isCorrect = (
      Math.abs(x - correctX) < tolerance &&
      Math.abs(y - correctY) < tolerance
    );
    if (isCorrect) {
      setPieces(prevPieces =>
        prevPieces.map(piece =>
          piece.id === draggedPiece.id
            ? { ...piece, x: correctX, y: correctY, rotation: 0 }
            : piece
        )
      );
      setTimeout(() => checkSolved(), 100);
    }
    setDraggedPiece(null);
  };

  const checkSolved = () => {
    const allCorrect = pieces.every(piece => (
      Math.abs(piece.x - piece.correctX) < 10 &&
      Math.abs(piece.y - piece.correctY) < 10 &&
      piece.rotation % 360 === 0
    ));
    if (allCorrect) {
      setSolved(true);
      setShowCongrats(true);
      setTimeout(() => setShowCongrats(false), 3000);
    }
  };

  const rotatePiece = (pieceId) => {
    setPieces(prevPieces =>
      prevPieces.map(piece =>
        piece.id === pieceId
          ? { ...piece, rotation: (piece.rotation + 90) % 360 }
          : piece
      )
    );
  };

  useEffect(() => {
    if (image) scramblePieces();
  }, [image, difficulty]);

  useEffect(() => {
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [draggedPiece, dragOffset]);

  return (
    <div className="container">
      <h1>Jigsaw Puzzle Game</h1>
      <div className="instructions">
        <h3>How to Play:</h3>
        <p>
          1. Upload an image to create your puzzle. <br />
          2. Choose your difficulty level. <br />
          3. Drag the scrambled pieces to their correct positions. <br />
          4. Solve the puzzle by placing all pieces correctly!
        </p>
      </div>
      {image && (
        <div className="upload-section" style={{ marginBottom: 20 }}>
          <label className="upload-btn">
            Upload New Image
            <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
          </label>
        </div>
      )}
      {!image ? (
        <div className="upload-section">
          <h3>Upload an Image to Create Your Puzzle</h3>
          <label className="upload-btn">
            Choose Image
            <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
          </label>
        </div>
      ) : (
        <>
          <div className="difficulty-selector">
            <h3>Difficulty Level</h3>
            <div>
              {['easy', 'medium', 'hard'].map(level => (
                <button
                  key={level}
                  className={`difficulty-btn ${difficulty === level ? 'active' : ''}`}
                  onClick={() => setDifficulty(level)}
                >
                  {level.charAt(0).toUpperCase() + level.slice(1)} ({getGridSize().rows}×{getGridSize().cols})
                </button>
              ))}
            </div>
          </div>
          <div className="controls">
            <button className="control-btn" onClick={scramblePieces}>Scramble Puzzle</button>
            <button className="control-btn reset" onClick={resetPuzzle}>Reset Puzzle</button>
          </div>
          <div className="puzzle-container">
            <div
              ref={boardRef}
              className="puzzle-board"
              style={{ width: `${boardSize.width}px`, height: `${boardSize.height}px` }}
            >
              {pieces.map(piece => (
                <div
                  key={piece.id}
                  className="puzzle-piece"
                  style={{
                    left: `${piece.x}px`,
                    top: `${piece.y}px`,
                    width: `${piece.width}px`,
                    height: `${piece.height}px`,
                    transform: `rotate(${piece.rotation}deg) scale(${piece.scale})`,
                    backgroundImage: image ? `url(${image.src})` : 'none',
                    backgroundSize: `${boardSize.width}px ${boardSize.height}px`,
                    backgroundPosition: `-${piece.correctX}px -${piece.correctY}px`
                  }}
                  onMouseDown={(e) => handleMouseDown(piece.id, e)}
                  onDoubleClick={() => rotatePiece(piece.id)}
                />
              ))}
            </div>
          </div>
        </>
      )}
      {showCongrats && (
        <div className="congrats">
          <h2>Congratulations!</h2>
          <p>You solved the puzzle!</p>
          <button className="congrats-btn" onClick={() => setShowCongrats(false)}>Continue</button>
        </div>
      )}
    </div>
  );
};

export default PuzzleGame;
