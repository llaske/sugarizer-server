//During the test the env variable is set to test
process.env.NODE_ENV = 'test';

//Require the dev-dependencies
var server = require('../../sugarizer.js');
var chai = require('chai');
var chaiHttp = require('chai-http');
var timestamp = +new Date();

//init server
chai.use(chaiHttp);
chai.should();

// Users used to check that user input is matched as plain text, not as a regular expression
var fakeUser = {
	'admin': '{"name":"RegexAdmin_' + (timestamp.toString()) + '","password":"pokemon","language":"en","role":"admin"}',
	'student': '{"name":"Regex Student_' + (timestamp.toString()) + '","color":{"stroke":"#FF0000","fill":"#0000FF"},"role":"student","password":"secret","language":"en"}'
};
var studentName = "Regex Student_" + (timestamp.toString());

function login(name, password, role) {
	var user = {"name": name};
	if (typeof password !== "undefined") {
		user.password = password;
	}
	if (typeof role !== "undefined") {
		user.role = role;
	}
	return chai.request(server)
		.post('/auth/login')
		.send({
			"user": JSON.stringify(user)
		});
}

// Report a failed check to mocha instead of throwing it from the response callback
function check(done, test) {
	return function(err, res) {
		try {
			test(res);
			done();
		} catch (e) {
			done(e);
		}
	};
}

describe('Regular expressions built from user input', function() {

	before((done) => {

		//delay for db connection for establish
		setTimeout(function() {
			chai.request(server)
				.post('/auth/signup')
				.send({
					"user": fakeUser.admin
				})
				.end(() => {
					chai.request(server)
						.post('/auth/login')
						.send({
							"user": fakeUser.admin
						})
						.end((err, res) => {
							fakeUser.admin = res.body;
							chai.request(server)
								.post('/api/v1/users/')
								.set('x-access-token', fakeUser.admin.token)
								.set('x-key', fakeUser.admin.user._id)
								.send({
									"user": fakeUser.student
								})
								.end((err, res) => {
									fakeUser.student = res.body;
									done();
								});
						});
				});
		}, 400);
	});

	describe('escape helper', () => {
		it('it should escape every regular expression character', () => {
			var regex = require('../controller/utils/regex');
			regex.escape('.*+?^${}()|[]\\').should.eql('\\.\\*\\+\\?\\^\\$\\{\\}\\(\\)\\|\\[\\]\\\\');
		});

		it('it should not change names and passwords that have no special character', () => {
			var regex = require('../controller/utils/regex');
			regex.escape('Regex Student_123').should.eql('Regex Student_123');
		});
	});

	describe('/POST auth/login', () => {
		it('it should login with the right password', (done) => {
			login(studentName, "secret", "student").end(check(done, (res) => {
				res.should.have.status(200);
				res.body.should.have.property('token');
			}));
		});

		it('it should still match name and password without case', (done) => {
			login(studentName.toUpperCase(), "SECRET", "student").end(check(done, (res) => {
				res.should.have.status(200);
			}));
		});

		it('it should still login with a list of roles', (done) => {
			login(studentName, "secret", ["student", "teacher"]).end(check(done, (res) => {
				res.should.have.status(200);
			}));
		});

		it('it should still login without a role', (done) => {
			login(studentName, "secret").end(check(done, (res) => {
				res.should.have.status(200);
			}));
		});

		it('it should not login with .* as password', (done) => {
			login(studentName, ".*", "student").end(check(done, (res) => {
				res.should.have.status(401);
				res.body.should.have.property('code').eql(1);
			}));
		});

		it('it should not login with a password that only matches as a pattern', (done) => {
			login(studentName, "secre.", "student").end(check(done, (res) => {
				res.should.have.status(401);
			}));
		});

		it('it should not login with a name that only matches as a pattern', (done) => {
			login("Regex.Student." + (timestamp.toString()), "secret", "student").end(check(done, (res) => {
				res.should.have.status(401);
			}));
		});

		it('it should not login with a role that only matches as a pattern', (done) => {
			login(studentName, "secret", "stud.*").end(check(done, (res) => {
				res.should.have.status(401);
			}));
		});

		it('it should refuse a password with a regular expression syntax error without crashing', (done) => {
			login(studentName, "sec(ret", "student").end(check(done, (res) => {
				res.should.have.status(401);
				res.body.should.have.property('code').eql(1);
			}));
		});
	});

	describe('/GET users', () => {
		function search(query) {
			return chai.request(server)
				.get('/api/v1/users/?' + query)
				.set('x-access-token', fakeUser.admin.token)
				.set('x-key', fakeUser.admin.user._id);
		}

		it('it should still search names by substring and without case', (done) => {
			search('q=STUDENT_' + (timestamp.toString())).end(check(done, (res) => {
				res.should.have.status(200);
				res.body.users.length.should.be.eql(1);
				res.body.users[0].should.have.property('name').eql(studentName);
			}));
		});

		it('it should match a search as plain text', (done) => {
			search('q=' + encodeURIComponent('.*')).end(check(done, (res) => {
				res.should.have.status(200);
				res.body.users.length.should.be.eql(0);
			}));
		});

		it('it should match a filter as plain text', (done) => {
			search('role=' + encodeURIComponent('stud.*')).end(check(done, (res) => {
				res.should.have.status(200);
				res.body.users.length.should.be.eql(0);
			}));
		});

		it('it should not crash on a search with a regular expression syntax error', (done) => {
			search('q=' + encodeURIComponent('(')).end(check(done, (res) => {
				res.should.have.status(200);
				res.body.users.length.should.be.eql(0);
			}));
		});
	});

	describe('/POST users', () => {
		it('it should still refuse a name that already exists in another case', (done) => {
			chai.request(server)
				.post('/api/v1/users/')
				.set('x-access-token', fakeUser.admin.token)
				.set('x-key', fakeUser.admin.user._id)
				.send({
					"user": '{"name":"' + studentName.toLowerCase() + '","color":{"stroke":"#FF0000","fill":"#0000FF"},"role":"student","password":"other","language":"en"}'
				})
				.end(check(done, (res) => {
					res.should.have.status(401);
					res.body.should.have.property('code').eql(22);
				}));
		});
	});

	after((done) => {
		chai.request(server)
			.delete('/api/v1/users/' + fakeUser.student._id)
			.set('x-access-token', fakeUser.admin.token)
			.set('x-key', fakeUser.admin.user._id)
			.end((err, res) => {
				res.should.have.status(200);
				chai.request(server)
					.delete('/api/v1/users/' + fakeUser.admin.user._id)
					.set('x-access-token', fakeUser.admin.token)
					.set('x-key', fakeUser.admin.user._id)
					.end((err, res) => {
						res.should.have.status(200);
						done();
					});
			});
	});
});
