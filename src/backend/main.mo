import Migration "migration";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";
import Stripe "stripe/stripe";
import OutCall "http-outcalls/outcall";
import Time "mo:core/Time";
import Map "mo:core/Map";
import Array "mo:core/Array";
import Iter "mo:core/Iter";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";

(with migration = Migration.run)
actor {
  // Initialize the access control system
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // User profile type
  public type UserProfile = {
    name : Text;
  };

  let userProfiles = Map.empty<Principal, UserProfile>();

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Stripe integration
  var stripeConfiguration : ?Stripe.StripeConfiguration = null;

  func getStripeConfiguration() : Stripe.StripeConfiguration {
    switch (stripeConfiguration) {
      case (null) { Runtime.trap("Stripe needs to be first configured") };
      case (?value) { value };
    };
  };

  public query func isStripeConfigured() : async Bool {
    stripeConfiguration != null;
  };

  public shared ({ caller }) func setStripeConfiguration(config : Stripe.StripeConfiguration) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can perform this action");
    };
    stripeConfiguration := ?config;
  };

  public shared ({ caller }) func getStripeSessionStatus(sessionId : Text) : async Stripe.StripeSessionStatus {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can check session status");
    };
    await Stripe.getSessionStatus(getStripeConfiguration(), sessionId, transform);
  };

  public shared ({ caller }) func createCheckoutSession(items : [Stripe.ShoppingItem], successUrl : Text, cancelUrl : Text) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create checkout sessions");
    };
    await Stripe.createCheckoutSession(getStripeConfiguration(), caller, items, successUrl, cancelUrl, transform);
  };

  public query func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  // Workout tracking
  type WorkoutLog = {
    exercise : Text;
    minutes : Nat;
    calories : Nat;
    timestamp : Time.Time;
    principal : Principal;
  };

  let workoutLogs = Map.empty<Nat, WorkoutLog>();
  var nextLogId = 0;

  func getCurrentDay(timestamp : Time.Time) : Int {
    timestamp / (1000000000 * 60 * 60 * 24);
  };

  public shared ({ caller }) func logWorkout(_session : Text, exercise : Text, minutes : Nat, calories : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can log workouts");
    };
    verifySubscription(caller);
    let log : WorkoutLog = {
      exercise;
      minutes;
      calories;
      timestamp = Time.now();
      principal = caller;
    };
    workoutLogs.add(nextLogId, log);
    nextLogId += 1;
  };

  public query ({ caller }) func getTodayLogs(_session : Text) : async [WorkoutLog] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view workout logs");
    };
    verifySubscription(caller);
    let today = getCurrentDay(Time.now());
    let allLogs = workoutLogs.values().toArray();
    allLogs.filter<WorkoutLog>(
      func(log) {
        log.principal == caller and getCurrentDay(log.timestamp) == today
      }
    );
  };

  public query ({ caller }) func checkSubscription(_session : Text) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can check subscription status");
    };
    verifySubscription(caller);
    true;
  };

  public query ({ caller }) func isSubscribed(_session : Text) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can check subscription status");
    };
    isUserSubscribed(caller);
  };

  func verifySubscription(caller : Principal) : () {
    if (not isUserSubscribed(caller)) {
      Runtime.trap("You must be subscribed to use this feature");
    };
  };

  func isUserSubscribed(_principal : Principal) : Bool {
    // TODO: Implement actual subscription verification logic with Stripe
    // For now, return true to allow testing
    true;
  };

  public query ({ caller }) func test(_session : Text) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access test endpoint");
    };
    "test";
  };
};

