'use client'

import { useEffect, useRef, useState } from 'react'

export default function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [score, setScore] = useState(0)
  const [gameOver, setGameOver] = useState(false)
  const [gameStarted, setGameStarted] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Set canvas size
    const resizeCanvas = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)

    // Game state
    const cat = {
      x: 100,
      y: canvas.height / 2,
      width: 50,
      height: 50,
      dy: 0,
      gravity: 0.6,
      jumpPower: -12,
      lane: 1, // 0 = top, 1 = middle, 2 = bottom
    }

    const obstacles: Array<{ x: number; lane: number; width: number; height: number }> = []
    let animationId: number
    let frameCount = 0
    let currentScore = 0
    let speed = 5

    const lanePositions = [
      canvas.height * 0.25,
      canvas.height * 0.5,
      canvas.height * 0.75
    ]

    // Handle input
    const handleTouch = (e: TouchEvent) => {
      e.preventDefault()
      if (!gameStarted) {
        setGameStarted(true)
        return
      }
      if (gameOver) {
        resetGame()
        return
      }

      const touch = e.touches[0]
      const tapY = touch.clientY

      if (tapY < canvas.height / 3) {
        cat.lane = Math.max(0, cat.lane - 1)
      } else if (tapY > canvas.height * 2 / 3) {
        cat.lane = Math.min(2, cat.lane + 1)
      } else {
        cat.dy = cat.jumpPower
      }
    }

    const handleClick = (e: MouseEvent) => {
      if (!gameStarted) {
        setGameStarted(true)
        return
      }
      if (gameOver) {
        resetGame()
        return
      }

      const clickY = e.clientY

      if (clickY < canvas.height / 3) {
        cat.lane = Math.max(0, cat.lane - 1)
      } else if (clickY > canvas.height * 2 / 3) {
        cat.lane = Math.min(2, cat.lane + 1)
      } else {
        cat.dy = cat.jumpPower
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!gameStarted) {
        setGameStarted(true)
        return
      }
      if (gameOver) {
        if (e.key === ' ' || e.key === 'Enter') {
          resetGame()
        }
        return
      }

      if (e.key === 'ArrowUp' || e.key === 'w') {
        cat.lane = Math.max(0, cat.lane - 1)
      } else if (e.key === 'ArrowDown' || e.key === 's') {
        cat.lane = Math.min(2, cat.lane + 1)
      } else if (e.key === ' ') {
        cat.dy = cat.jumpPower
      }
    }

    canvas.addEventListener('touchstart', handleTouch)
    canvas.addEventListener('click', handleClick)
    document.addEventListener('keydown', handleKeyDown)

    // Draw functions
    const drawCat = () => {
      const targetY = lanePositions[cat.lane]
      cat.dy += cat.gravity
      cat.y += cat.dy

      // Smooth lane transition
      if (Math.abs(cat.y - targetY) > 2) {
        cat.y += (targetY - cat.y) * 0.15
      } else {
        cat.y = targetY
        if (cat.dy > 0) cat.dy = 0
      }

      // Keep cat in bounds
      if (cat.y > targetY) {
        cat.y = targetY
        cat.dy = 0
      }

      // Draw cat body
      ctx.fillStyle = '#FF8C00'
      ctx.fillRect(cat.x, cat.y - cat.height / 2, cat.width, cat.height)

      // Draw cat ears
      ctx.fillStyle = '#FF8C00'
      ctx.beginPath()
      ctx.moveTo(cat.x + 5, cat.y - cat.height / 2)
      ctx.lineTo(cat.x + 15, cat.y - cat.height / 2 - 15)
      ctx.lineTo(cat.x + 15, cat.y - cat.height / 2)
      ctx.fill()

      ctx.beginPath()
      ctx.moveTo(cat.x + cat.width - 15, cat.y - cat.height / 2)
      ctx.lineTo(cat.x + cat.width - 5, cat.y - cat.height / 2 - 15)
      ctx.lineTo(cat.x + cat.width - 5, cat.y - cat.height / 2)
      ctx.fill()

      // Draw cat face
      ctx.fillStyle = '#000'
      ctx.fillRect(cat.x + 15, cat.y - 10, 5, 5) // eye
      ctx.fillRect(cat.x + 30, cat.y - 10, 5, 5) // eye

      // Draw tail
      ctx.strokeStyle = '#FF8C00'
      ctx.lineWidth = 8
      ctx.beginPath()
      ctx.moveTo(cat.x, cat.y)
      ctx.quadraticCurveTo(
        cat.x - 20,
        cat.y - 20 + Math.sin(frameCount * 0.1) * 10,
        cat.x - 30,
        cat.y + Math.sin(frameCount * 0.1) * 15
      )
      ctx.stroke()
    }

    const drawTracks = () => {
      ctx.strokeStyle = '#8B4513'
      ctx.lineWidth = 4

      for (let i = 0; i < 3; i++) {
        const y = lanePositions[i]

        // Rails
        ctx.beginPath()
        ctx.moveTo(0, y - 20)
        ctx.lineTo(canvas.width, y - 20)
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(0, y + 20)
        ctx.lineTo(canvas.width, y + 20)
        ctx.stroke()

        // Ties
        ctx.strokeStyle = '#654321'
        ctx.lineWidth = 6
        for (let x = (frameCount * speed) % 60; x < canvas.width; x += 60) {
          ctx.beginPath()
          ctx.moveTo(x, y - 25)
          ctx.lineTo(x, y + 25)
          ctx.stroke()
        }
        ctx.strokeStyle = '#8B4513'
        ctx.lineWidth = 4
      }
    }

    const drawObstacles = () => {
      obstacles.forEach(obs => {
        const y = lanePositions[obs.lane]

        // Draw obstacle (train car)
        ctx.fillStyle = '#DC143C'
        ctx.fillRect(obs.x, y - obs.height / 2, obs.width, obs.height)

        // Draw windows
        ctx.fillStyle = '#87CEEB'
        ctx.fillRect(obs.x + 10, y - 15, 20, 20)
        ctx.fillRect(obs.x + obs.width - 30, y - 15, 20, 20)

        // Draw wheels
        ctx.fillStyle = '#000'
        ctx.beginPath()
        ctx.arc(obs.x + 15, y + obs.height / 2, 8, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.arc(obs.x + obs.width - 15, y + obs.height / 2, 8, 0, Math.PI * 2)
        ctx.fill()
      })
    }

    const checkCollision = () => {
      const catLeft = cat.x
      const catRight = cat.x + cat.width
      const catTop = cat.y - cat.height / 2
      const catBottom = cat.y + cat.height / 2

      for (const obs of obstacles) {
        if (Math.abs(cat.lane - obs.lane) < 0.5) {
          const obsY = lanePositions[obs.lane]
          const obsLeft = obs.x
          const obsRight = obs.x + obs.width
          const obsTop = obsY - obs.height / 2
          const obsBottom = obsY + obs.height / 2

          if (
            catRight > obsLeft &&
            catLeft < obsRight &&
            catBottom > obsTop &&
            catTop < obsBottom
          ) {
            return true
          }
        }
      }
      return false
    }

    const resetGame = () => {
      cat.y = canvas.height / 2
      cat.dy = 0
      cat.lane = 1
      obstacles.length = 0
      frameCount = 0
      currentScore = 0
      speed = 5
      setScore(0)
      setGameOver(false)
      setGameStarted(true)
    }

    const gameLoop = () => {
      if (!gameStarted) {
        // Draw start screen
        ctx.fillStyle = '#87CEEB'
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        drawTracks()

        ctx.fillStyle = '#000'
        ctx.font = 'bold 36px Arial'
        ctx.textAlign = 'center'
        ctx.fillText('Cat Runner', canvas.width / 2, canvas.height / 3)

        ctx.font = '24px Arial'
        ctx.fillText('Tap to Start', canvas.width / 2, canvas.height / 2)

        ctx.font = '18px Arial'
        ctx.fillText('Top: Switch Up', canvas.width / 2, canvas.height * 0.65)
        ctx.fillText('Middle: Jump', canvas.width / 2, canvas.height * 0.72)
        ctx.fillText('Bottom: Switch Down', canvas.width / 2, canvas.height * 0.79)

        animationId = requestAnimationFrame(gameLoop)
        return
      }

      if (gameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        ctx.fillStyle = '#FFF'
        ctx.font = 'bold 48px Arial'
        ctx.textAlign = 'center'
        ctx.fillText('Game Over!', canvas.width / 2, canvas.height / 2 - 40)

        ctx.font = '32px Arial'
        ctx.fillText(`Score: ${currentScore}`, canvas.width / 2, canvas.height / 2 + 20)

        ctx.font = '24px Arial'
        ctx.fillText('Tap to Restart', canvas.width / 2, canvas.height / 2 + 80)

        animationId = requestAnimationFrame(gameLoop)
        return
      }

      frameCount++

      // Increase difficulty
      if (frameCount % 300 === 0) {
        speed += 0.5
      }

      // Clear canvas
      ctx.fillStyle = '#87CEEB'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Draw game elements
      drawTracks()
      drawObstacles()
      drawCat()

      // Spawn obstacles
      if (frameCount % 90 === 0) {
        const lane = Math.floor(Math.random() * 3)
        obstacles.push({
          x: canvas.width,
          lane,
          width: 70,
          height: 60
        })
      }

      // Update obstacles
      for (let i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].x -= speed

        if (obstacles[i].x + obstacles[i].width < 0) {
          obstacles.splice(i, 1)
          currentScore += 10
          setScore(currentScore)
        }
      }

      // Check collision
      if (checkCollision()) {
        setGameOver(true)
      }

      // Draw score
      ctx.fillStyle = '#000'
      ctx.font = 'bold 24px Arial'
      ctx.textAlign = 'left'
      ctx.fillText(`Score: ${currentScore}`, 20, 40)

      animationId = requestAnimationFrame(gameLoop)
    }

    gameLoop()

    return () => {
      cancelAnimationFrame(animationId)
      canvas.removeEventListener('touchstart', handleTouch)
      canvas.removeEventListener('click', handleClick)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', resizeCanvas)
    }
  }, [gameOver, gameStarted])

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      overflow: 'hidden',
      touchAction: 'none',
      position: 'fixed',
      top: 0,
      left: 0
    }}>
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          touchAction: 'none'
        }}
      />
    </div>
  )
}
