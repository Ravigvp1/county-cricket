import { useState, useEffect } from "react";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase/config";
import {
  Container,
  Typography,
  TextField,
  Button,
  Stack,
  Paper,
  List,
  ListItem,
  Divider,
  createTheme,
  ThemeProvider,
} from "@mui/material";
import SportsCricketIcon from "@mui/icons-material/SportsCricket";
import BoltIcon from "@mui/icons-material/Bolt";
import CancelIcon from "@mui/icons-material/Cancel";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import SentimentDissatisfiedIcon from "@mui/icons-material/SentimentDissatisfied";
import Confetti from "react-confetti";
import { useWindowSize } from "react-use";

// Theme
const theme = createTheme({
  palette: {
    primary: { main: "#2e7d32" },
    secondary: { main: "#f9a825" },
    error: { main: "#d32f2f" },
    success: { main: "#388e3c" },
    warning: { main: "#f57c00" },
  },
  typography: {
    fontFamily: "'Segoe UI', sans-serif",
    h4: { fontWeight: 700 },
    h5: { fontWeight: 600 },
    body1: { fontWeight: 500 },
  },
});

function App() {
  const [tempName, setTempName] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [isEditingName, setIsEditingName] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [lastUpdatedDisplay, setLastUpdatedDisplay] = useState("");

  const [score, setScore] = useState(0);
  const [fours, setFours] = useState(0);
  const [sixes, setSixes] = useState(0);
  const [balls, setBalls] = useState(0);
  const [outs, setOuts] = useState(0);
  const [overs, setOvers] = useState(0);
  const [ballsInOver, setBallsInOver] = useState(0);
  const [status, setStatus] = useState("Playing");
  const [history, setHistory] = useState([]);
  const [confirmTired, setConfirmTired] = useState(false);

  // Celebration states
  const { width, height } = useWindowSize();
  const [showConfetti, setShowConfetti] = useState(false);
  const [lastCelebration, setLastCelebration] = useState(0);
  const [milestoneMessage, setMilestoneMessage] = useState("");
  const [matchEndDateTime, setMatchEndDateTime] = useState(null); // For date/time stamp

  // Load from Firestore when playerName changes
  useEffect(() => {
    if (!playerName) {
      setIsEditingName(true);
      return;
    }
    const loadData = async () => {
      setLoadingData(true);
      try {
        const docRef = doc(db, "matches", playerName);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setScore(data.score || 0);
          setFours(data.fours || 0);
          setSixes(data.sixes || 0);
          setBalls(data.balls || 0);
          setOuts(data.outs || 0);
          setOvers(data.overs || 0);
          setBallsInOver(data.ballsInOver || 0);
          setStatus(data.status || "Playing");
          setHistory(data.history || []);
          if (data.lastUpdated?.toDate) {
            setLastUpdatedDisplay(data.lastUpdated.toDate().toLocaleString());
          } else {
            setLastUpdatedDisplay("");
          }
          if (data.matchEndDateTime) {
            setMatchEndDateTime(new Date(data.matchEndDateTime));
          } else {
            setMatchEndDateTime(null);
          }
        } else {
          resetMatchInternal();
        }
      } catch (error) {
        console.error("Error loading Firebase data:", error);
      } finally {
        setLoadingData(false);
      }
    };
    loadData();
  }, [playerName]);

  // Save to Firestore when match data changes
  useEffect(() => {
    if (!playerName) return;
    const saveData = async () => {
      try {
        await setDoc(doc(db, "matches", playerName), {
          score,
          fours,
          sixes,
          balls,
          outs,
          overs,
          ballsInOver,
          status,
          history,
          lastUpdated: serverTimestamp(),
          matchEndDateTime: matchEndDateTime ? matchEndDateTime.toISOString() : null,
        });
      } catch (error) {
        console.error("Error saving to Firebase:", error);
      }
    };
    saveData();
  }, [
    playerName,
    score,
    fours,
    sixes,
    balls,
    outs,
    overs,
    ballsInOver,
    status,
    history,
    matchEndDateTime,
  ]);

  // Celebrations on reaching or crossing milestones
  useEffect(() => {
    const milestones = [
      { value: 50, label: "Half Century" },
      { value: 100, label: "Century" },
      { value: 150, label: "150 Runs" },
      { value: 200, label: "Double Century" },
    ];

    const pendingMilestones = milestones.filter(
      (m) => m.value > lastCelebration && score >= m.value
    );

    if (pendingMilestones.length > 0) {
      const nextMilestone = pendingMilestones.reduce((prev, curr) =>
        prev.value < curr.value ? prev : curr
      );

      setShowConfetti(true);
      setMilestoneMessage(nextMilestone.label);
      setLastCelebration(nextMilestone.value);

      const timer = setTimeout(() => {
        setShowConfetti(false);
        setMilestoneMessage("");
      }, 4000);

      return () => clearTimeout(timer);
    }
  }, [score, lastCelebration]);

  // Check if score is milestone for scale animation
  const isMilestone = (score) => {
    return [50, 100, 150, 200].some((m) => score >= m && score < m + 6);
  };

  // Generate final match summary text for copying
  const getMatchSummaryText = () => {
    const dateString = matchEndDateTime
      ? matchEndDateTime.toLocaleString()
      : "";
    return (
      `🏏 Match Summary for ${playerName}:\n` +
      `Date/Time: ${dateString}\n` +
      `Total Score: ${score}\n` +
      `Fours: ${fours}, Sixes: ${sixes}, Outs: ${outs}\n` +
      `Overs: ${overs}.${ballsInOver}\n` +
      `Strike Rate: ${getStrikeRate()}\n` +
      `#CricketTracker`
    );
  };

  // Copy final summary to clipboard
  const copyMatchSummaryToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(getMatchSummaryText());
      alert("Match summary copied to clipboard!");
    } catch (err) {
      alert("Failed to copy! Please try manually.");
    }
  };

  // Action logger with over logic
  const logAction = (actionLabel) => {
    const nextBall = balls + 1;
    const nextBallsInOver = ballsInOver + 1;
    let updatedHistory = [
      ...history,
      `Over ${overs}.${nextBallsInOver}: ${actionLabel}`,
    ];
    if (nextBallsInOver === 6) {
      setOvers(overs + 1);
      setBallsInOver(0);
      updatedHistory.push(`End of Over ${overs + 1}`);
    } else {
      setBallsInOver(nextBallsInOver);
    }
    setBalls(nextBall);
    setHistory(updatedHistory);
  };

  // Actions
  const handleFour = () => {
    setScore((prev) => prev + 4);
    setFours((prev) => prev + 1);
    logAction("FOUR");
  };

  const handleSix = () => {
    setScore((prev) => prev + 6);
    setSixes((prev) => prev + 1);
    logAction("SIX");
  };

  const handleOut = () => {
    setOuts((prev) => prev + 1);
    setScore((prev) => prev - 6);
    logAction("OUT");
  };

  const handleDot = () => {
    logAction("DOT");
  };

  // Undo last ball action
  const undoLastBall = () => {
    if (balls === 0) return;

    let newHistory = [...history];
    let lastEntry = newHistory.pop();

    if (lastEntry?.startsWith("End of Over")) {
      lastEntry = newHistory.pop();
      setOvers((prev) => Math.max(prev - 1, 0));
      setBallsInOver(5);
    } else {
      setBallsInOver((prev) => Math.max(prev - 1, 0));
    }

    let action = "";
    if (lastEntry) {
      const splitIndex = lastEntry.indexOf(":");
      if (splitIndex !== -1) {
        action = lastEntry.slice(splitIndex + 2).trim();
      }
    }

    switch (action) {
      case "FOUR":
        setScore((prev) => prev - 4);
        setFours((prev) => Math.max(prev - 1, 0));
        break;
      case "SIX":
        setScore((prev) => prev - 6);
        setSixes((prev) => Math.max(prev - 1, 0));
        break;
      case "OUT":
        setOuts((prev) => Math.max(prev - 1, 0));
        setScore((prev) => prev + 6);
        break;
      case "DOT":
        break;
      default:
        break;
    }

    setBalls((prev) => Math.max(prev - 1, 0));
    setHistory(newHistory);
  };

  // Confirm end match sets status and stores date/time
  const confirmEndMatch = () => {
    setStatus("TIRED");
    setMatchEndDateTime(new Date()); // Store current date/time here
    logAction("TIRED");
    setConfirmTired(false);
  };

  // Reset match internal
  const resetMatchInternal = () => {
    setScore(0);
    setFours(0);
    setSixes(0);
    setBalls(0);
    setOuts(0);
    setOvers(0);
    setBallsInOver(0);
    setStatus("Playing");
    setHistory([]);
    setConfirmTired(false);
    setLastUpdatedDisplay("");
    setLastCelebration(0);
    setShowConfetti(false);
    setMilestoneMessage("");
    setMatchEndDateTime(null);
  };

  const resetMatch = () => {
    resetMatchInternal();
    setIsEditingName(true);
    setPlayerName("");
    setTempName("");
  };

  const getStrikeRate = () =>
    balls > 0 ? ((score / balls) * 100).toFixed(2) : "0.00";

  return (
    <ThemeProvider theme={theme}>
      <Container maxWidth="sm" sx={{ py: 3 }}>
        {showConfetti && (
          <Confetti width={width} height={height} recycle={false} />
        )}

        <Typography variant="h4" align="center" gutterBottom color="primary">
          🏏 County Cricket Tracker
        </Typography>

        {milestoneMessage && (
          <Typography
            variant="h6"
            align="center"
            color="secondary"
            sx={{ mb: 2, fontWeight: "bold" }}
          >
            🎉 {milestoneMessage} 🎉
          </Typography>
        )}

        {loadingData ? (
          <Typography align="center" sx={{ mb: 3 }}>
            Loading...
          </Typography>
        ) : isEditingName ? (
          <Paper sx={{ p: 3, mb: 3 }} elevation={4}>
            <Stack spacing={2}>
              <TextField
                label="Enter player name"
                fullWidth
                autoFocus
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (tempName.trim().length > 1) {
                      setPlayerName(tempName.trim());
                      setIsEditingName(false);
                    }
                  }
                }}
              />
              <Button
                variant="contained"
                color="secondary"
                disabled={tempName.trim().length < 2}
                onClick={() => {
                  if (tempName.trim().length > 1) {
                    setPlayerName(tempName.trim());
                    setIsEditingName(false);
                  }
                }}
              >
                Save Player Name
              </Button>
            </Stack>
          </Paper>
        ) : (
          <Stack
            direction="row"
            spacing={2}
            sx={{ mb: 3 }}
            alignItems="center"
          >
            <Typography variant="h6" color="secondary" sx={{ flexGrow: 1 }}>
              Player: {playerName}
            </Typography>
            <Button
              variant="outlined"
              size="small"
              onClick={() => {
                setTempName(playerName);
                setIsEditingName(true);
              }}
            >
              Change
            </Button>
          </Stack>
        )}

        <Paper sx={{ p: 3, mb: 3, borderRadius: 3 }} elevation={4}>
          <Typography variant="h6">Status: {status}</Typography>
          <Typography
            variant="h3"
            color="primary"
            sx={{
              fontWeight: 700,
              transition: "transform 0.3s ease",
              transform: isMilestone(score) ? "scale(1.2)" : "scale(1)",
            }}
          >
            {score}
          </Typography>
          <Typography>
            Fours: {fours} | Sixes: {sixes} | Outs: {outs} | Balls: {balls} | Overs: {overs}.{ballsInOver}
          </Typography>
          {lastUpdatedDisplay && (
            <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
              Last updated: {lastUpdatedDisplay}
            </Typography>
          )}
        </Paper>

        {status === "Playing" && (
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{ mb: 1 }}
            justifyContent="center"
            alignItems="center"
          >
            <Button
              variant="contained"
              color="warning"
              startIcon={<BoltIcon />}
              onClick={handleSix}
            >
              SIX
            </Button>
            <Button
              variant="contained"
              color="success"
              startIcon={<SportsCricketIcon />}
              onClick={handleFour}
            >
              FOUR
            </Button>
            <Button
              variant="contained"
              color="secondary"
              startIcon={<SentimentDissatisfiedIcon />}
              onClick={handleDot}
            >
              DOT
            </Button>
            <Button
              variant="contained"
              color="error"
              startIcon={<CancelIcon />}
              onClick={handleOut}
            >
              OUT
            </Button>
          </Stack>
        )}
        {status === "Playing" && balls > 0 && (
          <Button
            variant="outlined"
            color="secondary"
            onClick={undoLastBall}
            sx={{ width: "100%", mt: 2 }}
          >
            Undo Last Ball
          </Button>
        )}

        {status === "Playing" && !confirmTired && (
          <Button
            fullWidth
            variant="outlined"
            color="warning"
            startIcon={<SentimentDissatisfiedIcon />}
            onClick={() => setConfirmTired(true)}
            sx={{ mt: 1 }}
          >
            TIRED (End Match)
          </Button>
        )}

        {confirmTired && (
          <Paper sx={{ p: 3, mt: 3 }} elevation={3}>
            <Typography color="error" gutterBottom>
              ⚠ Are you sure you want to end the match?
            </Typography>
            <Stack direction="row" spacing={2}>
              <Button
                variant="contained"
                color="error"
                onClick={confirmEndMatch}
                fullWidth
              >
                Yes
              </Button>
              <Button
                variant="outlined"
                color="primary"
                onClick={() => setConfirmTired(false)}
                fullWidth
              >
                No
              </Button>
            </Stack>
          </Paper>
        )}

        {status === "TIRED" && (
          <Paper sx={{ p: 3, mt: 3, borderRadius: 3 }} elevation={4}>
            <Typography variant="h6">🏁 Final Summary</Typography>
            <Typography>Player: {playerName}</Typography>
            <Typography>Date/Time Ended: {matchEndDateTime ? matchEndDateTime.toLocaleString() : "N/A"}</Typography>
            <Typography>Total Score: {score}</Typography>
            <Typography>
              Fours: {fours} | Sixes: {sixes} | Outs: {outs}
            </Typography>
            <Typography>Overs: {overs}.{ballsInOver}</Typography>
            <Typography>Strike Rate: {getStrikeRate()}</Typography>
            {lastUpdatedDisplay && (
              <Typography variant="body2" color="textSecondary">
                Last updated: {lastUpdatedDisplay}
              </Typography>
            )}

            <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
              <Button
                variant="outlined"
                color="primary"
                onClick={copyMatchSummaryToClipboard}
              >
                Copy Match Summary
              </Button>

              <Button
                variant="contained"
                color="primary"
                startIcon={<RestartAltIcon />}
                onClick={resetMatch}
              >
                Reset Match
              </Button>
            </Stack>
          </Paper>
        )}

        <Paper sx={{ p: 3, mt: 4, borderRadius: 3 }} elevation={3}>
          <Typography variant="h6" gutterBottom>
            📜 Match Log
          </Typography>
          <List>
            {history.map((entry, index) => (
              <div
                key={index}
                style={{
                  background: index % 2 === 0 ? "#f9f9f9" : "#fff",
                  borderRadius: 4,
                }}
              >
                <ListItem>{entry}</ListItem>
                {index < history.length - 1 && <Divider />}
              </div>
            ))}
          </List>
        </Paper>
      </Container>
    </ThemeProvider>
  );
}

export default App;
