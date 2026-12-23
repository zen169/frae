interface OutfitProps {
  id: string;
  color: string;
  accent: string;
}

/**
 * Cute cozy 3D dog outfits portaled onto `nodes.Body` so they breathe and sway
 * automatically with BOTH FreyaTemplate and custom `/models/freya.glb`.
 */
export function FreyaOutfitMesh({ id, color, accent }: OutfitProps) {
  const isVest = id === 'outfit_vest';
  const isHoodie = id === 'outfit_hoodie';

  return (
    <group name="FreyaOutfit" position={[0, 0.02, 0.03]}>
      {/* Snug knit / quilted torso wrapping cleanly around both chest and back */}
      <mesh scale={[0.44, isVest ? 0.285 : 0.305, 0.415]}>
        <sphereGeometry args={[1, 28, 20]} />
        <meshStandardMaterial color={color} roughness={isVest ? 0.56 : 0.88} metalness={0.02} />
      </mesh>

      {/* Cozy neck rim hugging right beneath the Collar */}
      <mesh position={[0, 0.225, 0.04]} rotation={[Math.PI / 2 + 0.16, 0, 0]} scale={[1.04, 0.96, 1]}>
        <torusGeometry args={[0.262, 0.038, 12, 28]} />
        <meshStandardMaterial color={isHoodie ? color : accent} roughness={0.86} />
      </mesh>

      {/* Ribbed waist hem */}
      <mesh position={[0, -0.225, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.0, 0.96, 1]}>
        <torusGeometry args={[0.355, 0.042, 12, 28]} />
        <meshStandardMaterial color={isVest ? color : accent} roughness={0.86} />
      </mesh>

      {/* Cozy Sweater: cream ribbed chest stripe + tiny warm heart-like knit emblem */}
      {!isVest && !isHoodie && (
        <>
          <mesh position={[0, 0.0, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.025, 0.97, 0.95]}>
            <torusGeometry args={[0.435, 0.024, 10, 32]} />
            <meshStandardMaterial color={accent} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.08, 0.405]} scale={[0.075, 0.055, 0.032]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color={accent} roughness={0.82} />
          </mesh>
        </>
      )}

      {/* Puffer Vest: quilted puff seams + golden zipper + side pocket tabs */}
      {isVest && (
        <>
          {[-0.085, 0.075].map((y, idx) => (
            <mesh key={idx} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.015, 0.96, 0.92]}>
              <torusGeometry args={[idx === 0 ? 0.425 : 0.405, 0.032, 10, 28]} />
              <meshStandardMaterial color={color} roughness={0.5} />
            </mesh>
          ))}
          <mesh position={[0, -0.005, 0.428]} rotation={[0.08, 0, 0]}>
            <boxGeometry args={[0.036, 0.43, 0.025]} />
            <meshStandardMaterial color="#F5C451" metalness={0.58} roughness={0.3} />
          </mesh>
          {[-0.22, 0.22].map((px) => (
            <mesh key={px} position={[px, -0.09, 0.35]} rotation={[0.05, px > 0 ? 0.55 : -0.55, 0]}>
              <boxGeometry args={[0.11, 0.09, 0.032]} />
              <meshStandardMaterial color={accent} roughness={0.78} />
            </mesh>
          ))}
        </>
      )}

      {/* Starry Hoodie: folded back hood, cream kangaroo pocket, drawstrings & golden star */}
      {isHoodie && (
        <>
          <mesh position={[0, 0.22, -0.24]} rotation={[-0.42, 0, 0]} scale={[0.31, 0.14, 0.2]}>
            <sphereGeometry args={[1, 18, 12]} />
            <meshStandardMaterial color={color} roughness={0.86} />
          </mesh>
          <mesh position={[0, -0.1, 0.39]} rotation={[0.16, 0, 0]}>
            <boxGeometry args={[0.28, 0.13, 0.055]} />
            <meshStandardMaterial color={color} roughness={0.88} />
          </mesh>
          {[-0.085, 0.085].map((dx) => (
            <mesh key={dx} position={[dx, 0.13, 0.395]} rotation={[-0.18, 0, dx > 0 ? 0.08 : -0.08]}>
              <cylinderGeometry args={[0.011, 0.011, 0.19, 8]} />
              <meshStandardMaterial color={accent} roughness={0.8} />
            </mesh>
          ))}
          <mesh position={[0, 0.05, 0.425]} rotation={[0, 0, Math.PI / 4]}>
            <octahedronGeometry args={[0.058, 0]} />
            <meshStandardMaterial color={accent} metalness={0.35} roughness={0.35} />
          </mesh>
        </>
      )}
    </group>
  );
}

